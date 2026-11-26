import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';
import { CPP_COURSE } from '@/lib/courses';
import { oldestGroupFirst } from '@/lib/teacher-scope';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ разрешен только преподавателям' }, { status: 403 });
    }

    const requested = new URL(req.url).searchParams.get('course');
    const [teacherGroup, courses] = await Promise.all([
      db.group.findFirst({
        where: { teacherId: user.userId },
        orderBy: oldestGroupFirst,
        include: {
          students: {
            where: { role: 'STUDENT' },
            select: { id: true, name: true, email: true, avatar: true },
            orderBy: [{ name: 'asc' }, { id: 'asc' }],
          },
        },
      }),
      db.course.findMany({
        where: { isPublished: true },
        select: { id: true, slug: true, title: true },
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
      }),
    ]);
    const course = requested
      ? courses.find((candidate) => candidate.slug === requested)
      : courses.find((candidate) => candidate.slug === CPP_COURSE) ?? courses[0];
    const courseOptions = courses.map(({ slug, title }) => ({ slug, title }));
    if (requested && !course) {
      return NextResponse.json({ error: 'Курс не найден', courses: courseOptions }, { status: 404 });
    }

    const students = teacherGroup?.students ?? [];
    const studentIds = students.map((student) => student.id);
    const lesson = { module: { courseId: course?.id } };
    const step = { ...activeLessonStep, lesson };
    const byStudent = { studentId: { in: studentIds }, isCompleted: true };
    const [totalCourseLessons, totalCourseSteps, lessonGroups, stepGroups, solvedGroups] = course
      ? await Promise.all([
          db.lesson.count({ where: lesson }),
          db.lessonStep.count({ where: step }),
          db.lessonProgress.groupBy({ by: ['studentId'], where: { ...byStudent, lesson }, _count: { _all: true } }),
          db.stepProgress.groupBy({ by: ['studentId'], where: { ...byStudent, step }, _count: { _all: true } }),
          db.stepProgress.groupBy({ by: ['studentId'], where: { ...byStudent, step: { ...step, stepType: 'CODE_PRACTICE' } }, _count: { _all: true } }),
        ])
      : [0, 0, [], [], []] as const;

    const countByStudent = (counts: readonly { studentId: string; _count: { _all: number } }[]) =>
      new Map(counts.map(({ studentId, _count }) => [studentId, _count._all]));
    const lessonsDone = countByStudent(lessonGroups);
    const stepsDone = countByStudent(stepGroups);
    const tasksSolved = countByStudent(solvedGroups);

    const studentsProgress = students.map((student) => {
      const completedLessons = lessonsDone.get(student.id) ?? 0;
      const percent = totalCourseLessons ? Math.round((completedLessons / totalCourseLessons) * 100) : 0;
      return {
        ...student,
        completedLessons,
        percent,
        completedSteps: stepsDone.get(student.id) ?? 0,
        solvedTasks: tasksSolved.get(student.id) ?? 0,
        isLagging: totalCourseLessons > 0 && percent < 30,
      };
    });

    const totalStudents = students.length;
    const sum = (key: 'percent' | 'completedSteps' | 'solvedTasks') =>
      studentsProgress.reduce((total, student) => total + student[key], 0);

    return NextResponse.json({
      courses: courseOptions,
      selectedCourse: course?.slug ?? null,
      group: teacherGroup ? { id: teacherGroup.id, name: teacherGroup.name, code: teacherGroup.code } : null,
      totalStudents,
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
