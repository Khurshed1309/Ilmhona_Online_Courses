import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const user = await getCurrentUser();

    const course = await db.course.findFirst({
      include: {
        modules: {
          orderBy: { orderIndex: 'asc' },
          include: {
            lessons: {
              orderBy: { orderIndex: 'asc' },
              include: {
                steps: {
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
      return NextResponse.json({ error: 'Курс не найден' }, { status: 404 });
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
        const status = percent >= 100 ? 'COMPLETED' : completedSteps > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';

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
      course: {
        id: course.id,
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

