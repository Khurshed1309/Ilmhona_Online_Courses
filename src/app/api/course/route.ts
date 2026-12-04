import { examInfo, isTimedExam } from '@/lib/exam';
import { listedCourseWhere, publishedCourseWhere } from '@/lib/published-study';
import { combineStudyCounts } from '@/lib/study-metrics';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, summarizeTrackedLesson, trackedProgressStepSelect } from '@/lib/lesson-steps';

import { PRACTICE_PYTHON_COURSE } from '@/lib/courses';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();

    const requested = new URL(req.url).searchParams.get('course') || PRACTICE_PYTHON_COURSE;
    const [courses, course] = await Promise.all([
      db.course.findMany({
      where: listedCourseWhere,
      select: { slug: true, title: true, description: true, modules: { select: { _count: { select: { lessons: { where: { orderIndex: { gte: 0 } } } } } } } },
      orderBy: { title: 'asc' },
      }),
      db.course.findFirst({
      where: { slug: requested, ...publishedCourseWhere },
      include: {
        modules: {
          orderBy: { orderIndex: 'asc' },
          include: {
            examAttempts: user?.role === 'STUDENT'
              ? { where: { studentId: user.userId }, select: { expiresAt: true } } : false,
            lessons: {
            where: { orderIndex: { gte: 0 } },
              orderBy: { orderIndex: 'asc' },
              include: {
                steps: {
                  where: activeLessonStep,
                  select: { ...trackedProgressStepSelect(user?.userId), title: true, maxScore: true },
                  orderBy: { orderIndex: 'asc' },
                },
                progress: user
                  ? {
                      where: { studentId: user.userId },
                      select: { isCompleted: true, percent: true, completedSteps: true, totalSteps: true, completedAt: true },
                    }
                  : false,
              },
            },
          },
        },
      },
      }),
    ]);

    if (!course) {
      return NextResponse.json({ error: 'Курс не найден', courses }, { status: 404 });
    }

    const recent = user ? await db.stepProgress.findFirst({
      where: { studentId: user.userId, step: { orderIndex: { gte: 0 }, lesson: { orderIndex: { gte: 0 }, module: { courseId: course.id } } } },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      select: { step: { select: { lessonId: true } } },
    }) : null;
    const now = new Date();
    const formattedModules = course.modules.map(mod => {
      const timed = isTimedExam(mod);
      const lessons = mod.lessons.map(les => {
        const progress = summarizeTrackedLesson(les.steps, les.progress?.[0]?.isCompleted);
        return {
          id: les.id,
          title: les.title,
          description: les.description,
          estimatedMinutes: les.estimatedMinutes,
          stepsCount: les.steps.length,
          completedAt: progress.isCompleted ? les.progress?.[0]?.completedAt ?? null : null,
          ...progress,
          steps: timed ? [] : les.steps.map(({ id, stepType, title, maxScore }) => ({ id, stepType, title, maxScore })),
        };
      });
      const eligible = lessons.filter(lesson => lesson.totalSteps > 0);
      const exam = timed ? examInfo(mod.id, user?.role, mod.examAttempts?.[0]?.expiresAt ?? null,
        eligible.length > 0 && eligible.every(lesson => lesson.isCompleted), now) : null;
      return { id: mod.id, weekNumber: mod.weekNumber, title: mod.title, description: mod.description, lessons, exam };
    });

    // Calculate total stats
    let totalLessons = 0;
    let completedLessons = 0;
    formattedModules.forEach((m) => {
      m.lessons.forEach((l) => {
        if (l.totalSteps > 0) totalLessons++;
        if (l.isCompleted) completedLessons++;
      });
    });

    const totalPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    return NextResponse.json({
      courses: courses.map(({ modules, ...item }) => ({
        ...item, lessonCount: modules.reduce((total, module) => total + module._count.lessons, 0),
      })),
      course: {
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
        level: course.level,
        duration: course.duration,
        totalPercent,
        lastProgressLessonId: recent?.step.lessonId ?? null,
        study: combineStudyCounts(formattedModules.flatMap(module => module.lessons.map(lesson => lesson.study))),
        totalLessons,
        catalogLessonCount: formattedModules.reduce((sum, mod) => sum + mod.lessons.length, 0),
        completedLessons,
        modules: formattedModules,
      },
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось загрузить курс.' },
      { status: 500 }
    );
  }
}

