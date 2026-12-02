import { publishedCourseWhere } from '@/lib/published-study';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, progressStepSelect, measureStudy, summarizeLessonProgress } from '@/lib/lesson-steps';
import { DEFAULT_COURSE } from '@/lib/courses';
import { oldestGroupFirst } from '@/lib/teacher-scope';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ разрешен только преподавателям' }, { status: 403 });
    }

    const requested = new URL(req.url).searchParams.get('course');
    const [teacherGroups, courses, owner] = await Promise.all([
      db.group.findMany({
        where: { teacherId: user.userId },
        orderBy: oldestGroupFirst,
        include: {
          students: {
            where: { role: 'STUDENT' },
            select: { id: true, name: true, login: true, email: true, isBlocked: true, avatar: true },
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
          },
        },
      }),
      db.course.findMany({
        where: publishedCourseWhere,
        select: { id: true, slug: true, title: true },
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
      }),
      db.platformOwner.findUnique({ where: { id: 'owner' }, select: { userId: true } }),
    ]);
    const course = requested
      ? courses.find((candidate) => candidate.slug === requested)
      : courses.find((candidate) => candidate.slug === DEFAULT_COURSE) ?? courses[0];
    const courseOptions = courses.map(({ slug, title }) => ({ slug, title }));
    if (requested && !course) {
      return NextResponse.json({ error: 'Курс не найден', courses: courseOptions }, { status: 404 });
    }

    const teacherGroup = teacherGroups[0];
    const students = teacherGroups.flatMap(group => group.students).sort((a,b) => a.name.localeCompare(b.name, 'ru'));
    const studentIds = students.map((student) => student.id);
    const lesson = { module: { courseId: course?.id } };
    const step = { ...activeLessonStep, lesson };
    const byStudent = { studentId: { in: studentIds }, isCompleted: true };
    const [lessons, lessonRecords, stepRecords] = course
      ? await Promise.all([
          db.lesson.findMany({ where: lesson, select: { id: true, steps: { where: activeLessonStep, select: progressStepSelect } } }),
          db.lessonProgress.findMany({ where: { ...byStudent, lesson }, select: { studentId: true, lessonId: true } }),
          db.stepProgress.findMany({ where: { ...byStudent, step }, select: { studentId: true, stepId: true, score: true } }),
        ])
      : [[], [], []] as const;

    const available = lessons.map(item => ({ id: item.id, steps: item.steps.filter(countsTowardLesson) }))
      .filter(item => item.steps.length > 0);
    const totalCourseLessons = available.length;
    const totalCourseSteps = available.reduce((sum, item) => sum + item.steps.length, 0);
    const lessonKeys = new Set(lessonRecords.map(record => `${record.studentId}:${record.lessonId}`));
    const stepKeys = new Set(stepRecords.map(record => `${record.studentId}:${record.stepId}`));
    const scores = new Map(stepRecords.map(row => [`${row.studentId}:${row.stepId}`, row.score]));
    const catalogSteps = lessons.flatMap(item => item.steps);
    const studentsProgress = students.map(({ email, ...student }) => {
      let completedLessons = 0;
      let completedSteps = 0;
      let solvedTasks = 0;
      const isDone = (id: string) => stepKeys.has(`${student.id}:${id}`);
      for (const item of available) {
        const progress = summarizeLessonProgress(item.steps, isDone, lessonKeys.has(`${student.id}:${item.id}`));
        completedLessons += Number(progress.isCompleted);
        completedSteps += progress.completedSteps;
        solvedTasks += item.steps.filter(step => step.stepType === 'CODE_PRACTICE' && isDone(step.id)).length;
      }
      const percent = totalCourseLessons ? Math.round((completedLessons / totalCourseLessons) * 100) : 0;
      return {
        ...student, login: student.login ?? email, completedLessons, percent, completedSteps, solvedTasks,
        study: measureStudy(catalogSteps, isDone, id => scores.get(`${student.id}:${id}`) ?? 0),
        isLagging: totalCourseLessons > 0 && percent < 30,
      };
    });

    const totalStudents = students.length;
    const sum = (key: 'percent' | 'completedSteps' | 'solvedTasks') =>
      studentsProgress.reduce((total, student) => total + student[key], 0);

    return NextResponse.json({
      courses: courseOptions,
      selectedCourse: course?.slug ?? null,
      group: teacherGroup ? {
        id: teacherGroup.id,
        name: owner ? 'Ученики Ilmhona' : teacherGroup.name,
        code: owner ? undefined : teacherGroup.code,
      } : null,
      totalStudents,
      study: measureStudy(catalogSteps, () => false),
      totalLessons: totalCourseLessons,
      totalSteps: totalCourseSteps,
      totalStudentSteps: totalCourseSteps * totalStudents,
      totalSolvedTasks: sum('solvedTasks'),
      totalCompletedSteps: sum('completedSteps'),
      avgProgress: totalStudents ? Math.round(sum('percent') / totalStudents) : 0,
      studentsProgress,
    });
  } catch (error) {
    console.error('Teacher stats failed', error);
    return NextResponse.json({ error: 'Не удалось загрузить успеваемость' }, { status: 500 });
  }
}
