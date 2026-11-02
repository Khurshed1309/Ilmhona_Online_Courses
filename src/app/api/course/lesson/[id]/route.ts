import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const lessonId = params.id;
    const user = await getCurrentUser();

    const lesson = await db.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: {
          include: {
            course: true,
          },
        },
        steps: {
          orderBy: { orderIndex: 'asc' },
        },
        progress: user
          ? {
              where: { studentId: user.userId },
            }
          : false,
      },
    });

    if (!lesson) {
      return NextResponse.json({ error: 'Урок не найден' }, { status: 404 });
    }

    // Fetch all course modules and lessons for Stepik-style left sidebar
    const allModulesRaw = await db.module.findMany({
      where: { courseId: lesson.module.courseId },
      orderBy: { orderIndex: 'asc' },
      include: {
        lessons: {
          orderBy: { orderIndex: 'asc' },
          include: {
            steps: { select: { id: true } },
            progress: user
              ? {
                  where: { studentId: user.userId },
                  select: { isCompleted: true, percent: true, completedSteps: true, totalSteps: true },
                }
              : false,
          },
        },
      },
    });

    let totalLessonsCount = 0;
    let completedLessonsCount = 0;

    const allModules = allModulesRaw.map((m) => ({
      id: m.id,
      weekNumber: m.weekNumber,
      title: m.title,
      description: m.description,
      lessons: m.lessons.map((les) => {
        totalLessonsCount++;
        const isDone = les.progress?.[0]?.isCompleted ?? false;
        if (isDone) completedLessonsCount++;
        const totalSteps = les.steps?.length || 1;
        const compSteps = les.progress?.[0]?.completedSteps ?? (isDone ? totalSteps : 0);

        return {
          id: les.id,
          title: les.title,
          orderIndex: les.orderIndex,
          isCompleted: isDone,
          percent: les.progress?.[0]?.percent ?? 0,
          completedSteps: compSteps,
          totalSteps,
        };
      }),
    }));

    // Find flat index for global previous/next lesson across entire course
    const allFlatLessons = allModules.flatMap((m) => m.lessons);
    const globalCurrentIndex = allFlatLessons.findIndex((l) => l.id === lessonId);
    const prevLesson = globalCurrentIndex > 0 ? allFlatLessons[globalCurrentIndex - 1] : null;
    const nextLesson =
      globalCurrentIndex < allFlatLessons.length - 1
        ? allFlatLessons[globalCurrentIndex + 1]
        : null;

    // Fetch student's step progress and latest submissions
    let stepsWithProgress = lesson.steps.map((step) => ({
      ...step,
      isCompleted: false,
      score: 0,
      userCode: step.starterCode || '',
    }));

    if (user) {
      const stepProgresses = await db.stepProgress.findMany({
        where: {
          studentId: user.userId,
          stepId: { in: lesson.steps.map((s) => s.id) },
        },
      });

      const submissions = await db.submission.findMany({
        where: {
          studentId: user.userId,
          stepId: { in: lesson.steps.map((s) => s.id) },
        },
        orderBy: { createdAt: 'desc' },
      });

      const progressMap = new Map(stepProgresses.map((p) => [p.stepId, p]));

      stepsWithProgress = lesson.steps.map((step) => {
        const prog = progressMap.get(step.id);
        const lastSub = submissions.find((s) => s.stepId === step.id);

        let publicTestCases = '';
        if (step.testCases) {
          try {
            const allTests = JSON.parse(step.testCases);
            if (Array.isArray(allTests)) {
              publicTestCases = JSON.stringify(allTests.filter((t: any) => !t.isHidden));
            }
          } catch {
            publicTestCases = step.testCases;
          }
        }

        return {
          ...step,
          testCases: publicTestCases || step.testCases,
          isCompleted: prog?.isCompleted ?? false,
          score: prog?.score ?? 0,
          userCode: lastSub?.code || prog?.lastCode || step.starterCode || '',
        };
      });
    }

    return NextResponse.json({
      lesson: {
        id: lesson.id,
        title: lesson.title,
        description: lesson.description,
        estimatedMinutes: lesson.estimatedMinutes,
        orderIndex: lesson.orderIndex,
        module: {
          id: lesson.module.id,
          weekNumber: lesson.module.weekNumber,
          title: lesson.module.title,
        },
        steps: stepsWithProgress,
        prevLesson,
        nextLesson,
      },
      sidebar: {
        totalLessons: totalLessonsCount,
        completedLessons: completedLessonsCount,
        progressPercent:
          totalLessonsCount > 0
            ? Math.round((completedLessonsCount / totalLessonsCount) * 100)
            : 0,
        modules: allModules,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
