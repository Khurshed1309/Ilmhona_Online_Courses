import { publishedCourseWhere } from '@/lib/published-study';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, progressStepSelect, measureStudy, summarizeLessonProgress } from '@/lib/lesson-steps';
import { oldestGroupFirst } from '@/lib/teacher-scope';

import { DEFAULT_COURSE } from '@/lib/courses';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const teacherGroups = await db.group.findMany({
      where: { teacherId: user.userId },
      orderBy: oldestGroupFirst,
      include: {
        students: {
          where: { role: 'STUDENT' },
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            login: true,
        email: true,
            isBlocked: true,
            avatar: true,
          },
        },
      },
    });

    const teacherGroup = teacherGroups[0];
    const students = teacherGroups.flatMap(group => group.students).sort((a,b) => a.name.localeCompare(b.name, 'ru'));
    const studentIds = students.map((s) => s.id);

    const slug = new URL(req.url).searchParams.get('course') || DEFAULT_COURSE;
    const courses = await db.course.findMany({
      where: publishedCourseWhere,
      select: { slug: true, title: true },
      orderBy: { title: 'asc' },
    });
    if (!courses.some(course => course.slug === slug)) {
      return NextResponse.json({ error: 'Курс не найден', courses }, { status: 404 });
    }
    const modules = await db.module.findMany({
      where: { course: { slug, ...publishedCourseWhere } },
      orderBy: { orderIndex: 'asc' },
      include: {
        lessons: {
            where: { orderIndex: { gte: 0 } },
          orderBy: { orderIndex: 'asc' },
          include: {
            steps: {
              where: activeLessonStep,
              select: { ...progressStepSelect, title: true },
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
      },
    });

    const allLessons = modules.flatMap((m) =>
      m.lessons.map((les) => ({
        id: les.id,
        weekNumber: m.weekNumber,
        moduleTitle: m.title,
        title: les.title,
        orderIndex: les.orderIndex,
        steps: les.steps.filter(countsTowardLesson),
        allSteps: les.steps,
      }))
    );

    // Fetch all step progress for all students
    const stepProgresses = await db.stepProgress.findMany({
      where: {
        studentId: { in: studentIds },
        isCompleted: true,
        step: { ...activeLessonStep, lesson: { module: { course: { slug, ...publishedCourseWhere } } } },
      },
      select: {
        studentId: true,
        stepId: true,
        score: true,
      },
    });

    const lessonProgresses = await db.lessonProgress.findMany({
      where: { studentId: { in: studentIds }, isCompleted: true, lesson: { module: { course: { slug, ...publishedCourseWhere } } } },
      select: { studentId: true, lessonId: true },
    });
    const completedLessonsSet = new Set(lessonProgresses.map(({ studentId, lessonId }) => `${studentId}:${lessonId}`));

    // Set of completed step keys: `${studentId}:${stepId}`
    const completedSet = new Set(stepProgresses.map((sp) => `${sp.studentId}:${sp.stepId}`));

    const scores = new Map(stepProgresses.map(row => [`${row.studentId}:${row.stepId}`, row.score]));
    const catalogSteps = allLessons.flatMap(lesson => lesson.allSteps);

    // Build matrix for each student
    const finalMatrix = students.map((st) => {
      let completedLessons = 0;
      let totalCompletedSteps = 0;
      const lessonsMap: Record<string, any> = {};

      allLessons.forEach((les) => {
        const isDone = (id: string) => completedSet.has(`${st.id}:${id}`);
        const progress = summarizeLessonProgress(les.steps, isDone, completedLessonsSet.has(`${st.id}:${les.id}`));
        if (progress.isCompleted) completedLessons++;
        totalCompletedSteps += progress.completedSteps;
        const stoppedAt = les.steps.find(step => !isDone(step.id))?.title;

        lessonsMap[les.id] = {
          lessonId: les.id,
          ...progress,
          study: measureStudy(les.allSteps, isDone, id => scores.get(`${st.id}:${id}`) ?? 0),
          stoppedAt: progress.status === 'UNAVAILABLE' ? 'Нет доступных для зачёта шагов'
            : progress.isCompleted ? 'Завершён' : stoppedAt || 'Не начат',
        };
      });

      const totalLessonsCount = allLessons.filter(lesson => lesson.steps.length > 0).length;
      const overallPercent = totalLessonsCount > 0 ? Math.round((completedLessons / totalLessonsCount) * 100) : 0;

      return {
        student: st,
        completedLessons,
        totalLessonsCount,
        totalCompletedSteps,
        overallPercent,
        study: measureStudy(catalogSteps, id => completedSet.has(`${st.id}:${id}`), id => scores.get(`${st.id}:${id}`) ?? 0),
        lessons: lessonsMap,
      };
    });

    return NextResponse.json({
      courses,
      group: teacherGroup ? { id: teacherGroup.id, name: 'Ученики Ilmhona' } : null,
      lessons: allLessons.map((l) => ({
        id: l.id,
        weekNumber: l.weekNumber,
        moduleTitle: l.moduleTitle,
        title: l.title,
        totalSteps: l.steps.length,
      })),
      matrix: finalMatrix,
      study: measureStudy(catalogSteps, () => false),
    });
  } catch (error) {
    console.error('teacher/matrix failed', error);
    return NextResponse.json({ error: 'Не удалось загрузить матрицу' }, { status: 500 });
  }
}
