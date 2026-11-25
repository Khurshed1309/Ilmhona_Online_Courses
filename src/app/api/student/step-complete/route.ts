import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    const { stepId, score = 10 } = await req.json();

    if (!stepId) {
      return NextResponse.json({ error: 'stepId не указан' }, { status: 400 });
    }

    const step = await db.lessonStep.findUnique({
      where: { id: stepId },
      include: { lesson: true },
    });

    if (!step) {
      return NextResponse.json({ error: 'Шаг не найден' }, { status: 404 });
    }

    if (step.stepType === 'CODE_PRACTICE') {
      return NextResponse.json({ error: 'Отправьте решение на проверку' }, { status: 400 });
    }

    // Mark step complete
    await db.stepProgress.upsert({
      where: {
        studentId_stepId: {
          studentId: user.userId,
          stepId,
        },
      },
      update: {
        isCompleted: true,
        score,
        completedAt: new Date(),
      },
      create: {
        studentId: user.userId,
        stepId,
        isCompleted: true,
        score,
        completedAt: new Date(),
      },
    });

    // Recalculate lesson progress
    const totalSteps = await db.lessonStep.count({
      where: { lessonId: step.lessonId },
    });

    const completedSteps = await db.stepProgress.count({
      where: {
        studentId: user.userId,
        step: { lessonId: step.lessonId },
        isCompleted: true,
      },
    });

    const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    await db.lessonProgress.upsert({
      where: {
        studentId_lessonId: {
          studentId: user.userId,
          lessonId: step.lessonId,
        },
      },
      update: {
        percent,
        completedSteps,
        totalSteps,
        isCompleted: percent >= 100,
        completedAt: percent >= 100 ? new Date() : undefined,
      },
      create: {
        studentId: user.userId,
        lessonId: step.lessonId,
        percent,
        completedSteps,
        totalSteps,
        isCompleted: percent >= 100,
        completedAt: percent >= 100 ? new Date() : undefined,
      },
    });

    return NextResponse.json({
      success: true,
      percent,
      completedSteps,
      totalSteps,
      isLessonCompleted: percent >= 100,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

