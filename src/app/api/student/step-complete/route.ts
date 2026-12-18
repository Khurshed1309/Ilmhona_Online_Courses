import { publishedStepWhere } from '@/lib/published-study';
import { checkStepik, isStepikStep, readStepik } from '@/lib/stepik';
import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { correctQuizAnswer, readQuiz, validQuizAnswer, type QuizFeedback } from '@/lib/quizzes';
import { countsTowardLesson } from '@/lib/lesson-steps';
import { refreshLessonProgressInTransaction } from '@/lib/lesson-progress-store';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    // Bound the body before parsing it, including when Content-Length is absent.
    const body = await readJson(req, 65536).catch(error => error);
    if (body instanceof RequestBodyTooLarge) {
      return NextResponse.json({ error: 'Превышен размер запроса.' }, { status: 413 });
    }
    const payload = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null;
    const stepId = payload?.stepId;
    if (payload?.expectedUserId !== undefined && payload.expectedUserId !== user.userId) {
      return NextResponse.json({ error: 'Аккаунт изменился. Обновите страницу.' }, { status: 409 });
    }

    if (typeof stepId !== 'string' || !stepId) {
      return NextResponse.json({ error: 'stepId не указан' }, { status: 400 });
    }

    const step = await db.lessonStep.findFirst({
      where: { id: stepId, orderIndex: { gte: 0 }, ...publishedStepWhere },
    });

    if (!step) {
      return NextResponse.json({ error: 'Шаг не найден' }, { status: 404 });
    }

    if (step.stepType === 'CODE_PRACTICE') {
      return NextResponse.json({ error: 'Отправьте решение на проверку' }, { status: 400 });
    }

    if (!countsTowardLesson(step)) {
      return NextResponse.json({ error: 'Автопроверка этого шага недоступна' }, { status: 422 });
    }

    let score = step.maxScore;
    let fullyCorrect: boolean | undefined;
    let quiz: QuizFeedback | undefined;
    if (isStepikStep(step.id) && !['THEORY', 'VIDEO'].includes(step.stepType)) {
      const result = checkStepik(readStepik(step.id, step.quizData), payload?.answers);
      if (result === null) return NextResponse.json({ error: 'Автопроверка этого шага недоступна' }, { status: 422 });
      if (!result) return NextResponse.json({ success: true, stepCompleted: false, score: 0 });
    }
    if (step.stepType === 'QUIZ') {
      const questions = readQuiz(step.quizData);
      const answers = payload?.answers;
      if (!questions.length || !Array.isArray(answers) || answers.length !== questions.length ||
          !answers.every((answer, index) => validQuizAnswer(answer, questions[index]))) {
        return NextResponse.json({ error: 'Ответьте на все вопросы теста.' }, { status: 400 });
      }
      const correctCount = questions.reduce((sum, question, index) => sum + Number(correctQuizAnswer(answers[index], question.correctIndexes)), 0);
      fullyCorrect = correctCount === questions.length;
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
    const saved = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${JSON.stringify([user.userId, stepId])},0))::text`;
      const rewardWhere = {studentId_taskKey:{studentId:user.userId,taskKey:'step:'+stepId}};
      const eligible = !['THEORY','VIDEO','SUMMARY'].includes(step.stepType) && step.maxScore>0;
      const priorReward = eligible && await tx.studentReward.findUnique({where:rewardWhere,select:{points:true}});
      if (priorReward && priorReward.points === 0) return null;
      const priorStep = await tx.stepProgress.findUnique({ where: stepWhere });
      await tx.stepProgress.upsert({
        where: stepWhere,
        update: {
          isCompleted: true,
          fullyCorrect: priorStep?.fullyCorrect || fullyCorrect,
          score: Math.max(priorStep?.score ?? 0, score),
          completedAt: priorStep?.completedAt ?? new Date(),
        },
        create: {
          fullyCorrect,
          studentId: user.userId,
          stepId,
          isCompleted: true,
          score,
          completedAt: new Date(),
        },
      });
      const lessonProgress = await refreshLessonProgressInTransaction(tx, user.userId, step.lessonId);
      const rewardGranted = eligible && !priorReward
        ? (await tx.studentReward.findUnique({ where: rewardWhere, select: { points: true } }))?.points ?? 0
        : 0;
      return { lessonProgress, rewardGranted };
    });

    if (!saved) return NextResponse.json({ error: 'Зачёт аннулирован преподавателем. Только преподаватель может восстановить баллы.' }, { status: 403 });

    const { percent, completedSteps, totalSteps, isCompleted: isLessonCompleted } = saved.lessonProgress;

    return NextResponse.json({
      success: true,
      stepCompleted: true,
      rewardGranted: saved.rewardGranted,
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

