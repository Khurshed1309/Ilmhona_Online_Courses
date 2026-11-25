import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';

import { CPP_COURSE } from '@/lib/courses';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();

    const requested = new URL(req.url).searchParams.get('course') || CPP_COURSE;
    const courses = await db.course.findMany({
      where: { isPublished: true },
      select: { slug: true, title: true, description: true, modules: { select: { _count: { select: { lessons: true } } } } },
      orderBy: { title: 'asc' },
    });
    const course = await db.course.findFirst({
      where: { slug: requested, isPublished: true },
      include: {
        modules: {
          orderBy: { orderIndex: 'asc' },
          include: {
            lessons: {
              orderBy: { orderIndex: 'asc' },
              include: {
                steps: {
                  where: activeLessonStep,
                  select: { id: true, stepType: true, title: true, maxScore: true },
                  orderBy: { orderIndex: 'asc' },
                },
                progress: user
                  ? {
                      where: { studentId: user.userId },
                      select: { isCompleted: true, percent: true, completedSteps: true, totalSteps: true },
                    }
                  : false,
              },
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Курс не найден', courses }, { status: 404 });
    }

    // Format response with lesson completion info
    const formattedModules = course.modules.map((mod) => ({
      id: mod.id,
      weekNumber: mod.weekNumber,
      title: mod.title,
      description: mod.description,
      lessons: mod.lessons.map((les) => {
        const studentProgress = les.progress?.[0];
        const totalSteps = les.steps.length;
        const completedSteps = studentProgress?.completedSteps ?? (studentProgress?.isCompleted ? totalSteps : Math.round(((studentProgress?.percent ?? 0) / 100) * totalSteps));
        const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
        const status = studentProgress?.isCompleted || percent >= 100 ? 'COMPLETED' : completedSteps > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';

        return {
          id: les.id,
          title: les.title,
          description: les.description,
          estimatedMinutes: les.estimatedMinutes,
          stepsCount: totalSteps,
          totalSteps,
          completedSteps,
          percent,
          status,
          isCompleted: status === 'COMPLETED',
          steps: les.steps,
        };
      }),
    }));

    // Calculate total stats
    let totalLessons = 0;
    let completedLessons = 0;
    formattedModules.forEach((m) => {
      m.lessons.forEach((l) => {
        totalLessons++;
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
        totalLessons,
        completedLessons,
        modules: formattedModules,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

