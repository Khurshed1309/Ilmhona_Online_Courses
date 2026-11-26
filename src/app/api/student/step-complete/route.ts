import { checkStepik, isStepikStep, readStepik } from '@/lib/stepik';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { correctQuizAnswer, readQuiz, validQuizAnswer, type QuizFeedback } from '@/lib/quizzes';
import { activeLessonStep } from '@/lib/lesson-steps';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    const payload = await req.json().catch(() => null);
    const stepId = payload?.stepId;

    if (typeof stepId !== 'string' || !stepId) {
      return NextResponse.json({ error: 'stepId не указан' }, { status: 400 });
    }

    const step = await db.lessonStep.findUnique({
      where: { id: stepId },
      include: { lesson: { include: { module: { include: { course: true } } } } },
    });

    if (!step?.lesson.module.course.isPublished || step.orderIndex < 0) {
      return NextResponse.json({ error: 'Шаг не найден' }, { status: 404 });
    }

    if (step.stepType === 'CODE_PRACTICE') {
      return NextResponse.json({ error: 'Отправьте решение на проверку' }, { status: 400 });
    }

    let score = step.maxScore;
    let quiz: QuizFeedback | undefined;
    if (isStepikStep(step.id) && !['THEORY', 'VIDEO'].includes(step.stepType)) {
      const result = checkStepik(readStepik(step.id, step.quizData), payload.answers);
      if (result === null) return NextResponse.json({ error: 'Автопроверка этого шага недоступна' }, { status: 422 });
      if (!result) return NextResponse.json({ success: true, stepCompleted: false, score: 0 });
    }
    if (step.stepType === 'QUIZ') {
      const questions = readQuiz(step.quizData);
      const answers = payload.answers;
      if (!questions.length || !Array.isArray(answers) || answers.length !== questions.length ||
          !answers.every((answer, index) => validQuizAnswer(answer, questions[index]))) {
        return NextResponse.json({ error: 'Ответьте на все вопросы теста.' }, { status: 400 });
      }
      const correctCount = questions.reduce((sum, question, index) => sum + Number(correctQuizAnswer(answers[index], question.correctIndexes)), 0);
      score = Math.round(step.maxScore * correctCount / questions.length);
      quiz = {
        correctCount,
        feedback: questions.map(({ correctIndexes, explanation }) => ({ correctIndex: correctIndexes[0], correctIndexes, explanation })),
      };
      if (correctCount === 0) {
        return NextResponse.json({ success: true, stepCompleted: false, score: 0, quiz });
      }
    }

    const stepWhere = { studentId_stepId: { studentId: user.userId, stepId } };
    const priorStep = await db.stepProgress.findUnique({ where: stepWhere });
    await db.stepProgress.upsert({
      where: stepWhere,
      update: {
        isCompleted: true,
        score: Math.max(priorStep?.score ?? 0, score),
        completedAt: priorStep?.completedAt ?? new Date(),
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
      where: { lessonId: step.lessonId, ...activeLessonStep },
    });

    const completedSteps = await db.stepProgress.count({
      where: {
        studentId: user.userId,
        step: { lessonId: step.lessonId, ...activeLessonStep },
        isCompleted: true,
      },
    });

    const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    const previous = await db.lessonProgress.findUnique({
      where: { studentId_lessonId: { studentId: user.userId, lessonId: step.lessonId } },
      select: { isCompleted: true, completedAt: true },
    });
    const isLessonCompleted = Boolean(previous?.isCompleted || percent === 100);
    const completedAt = isLessonCompleted ? previous?.completedAt ?? new Date() : undefined;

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
        isCompleted: isLessonCompleted,
        completedAt,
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
      stepCompleted: true,
      score,
      quiz,
      percent,
      completedSteps,
      totalSteps,
      isLessonCompleted,
    });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось сохранить результат шага.' },
      { status: 500 }
    );
  }
}

