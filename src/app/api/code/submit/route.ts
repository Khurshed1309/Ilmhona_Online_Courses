import { isStepikStep, readStepik } from '@/lib/stepik';
import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { refreshLessonProgress } from '@/lib/lesson-progress-store';
import { submitCppCode, type TestCase } from '@/lib/cpp-runner';
import { courseLanguage } from '@/lib/courses';
import { submitPythonCode } from '@/lib/python-runner';
import { publishedAssignmentWhere, publishedStepWhere, publishedSubmissionWhere } from '@/lib/published-study';

import { executionQueue } from '@/lib/execution-queue';
import { executionResponse, executionJson } from '@/lib/execution-response';
import type { ExecutionProgress } from '@/lib/execution-events';

export const runtime = 'nodejs';

export function POST(req: Request) {
  return executionResponse(req, (progress, signal) => submitCode(req, progress, signal));
}

async function submitCode(req: Request, progress: ExecutionProgress, signal: AbortSignal) {
  const started = performance.now();
  try {
    progress({ stage: 'auth' });
    const user = await getCurrentUser();
    const auth = performance.now() - started;
    if (!user) {
      return NextResponse.json(
        { error: 'Требуется авторизация для отправки решения' },
        { status: 401 }
      );
    }

    let request;
    try {
      request = await readJson(req, 512 * 1024);
    } catch (error) {
      if (error instanceof RequestBodyTooLarge) {
        return NextResponse.json({ error: 'Превышен размер запроса.' }, { status: 413 });
      }
      return NextResponse.json({ error: 'Не удалось прочитать решение' }, { status: 400 });
    }
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return NextResponse.json({ error: 'Некорректный запрос проверки' }, { status: 400 });
    }
    const { code, stepId: rawStepId, assignmentId: rawAssignmentId, taskIndex: rawTaskIndex, expectedUserId } = request as Record<string, unknown>;
    const stepId = typeof rawStepId === 'string' ? rawStepId : undefined;
    const assignmentId = typeof rawAssignmentId === 'string' ? rawAssignmentId : undefined;
    const taskIndex = typeof rawTaskIndex === 'number' ? rawTaskIndex : undefined;
    if (expectedUserId !== undefined && expectedUserId !== user.userId) {
      return NextResponse.json({ error: 'Аккаунт изменился. Обновите страницу.' }, { status: 409 });
    }

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Код программы не передан' },
        { status: 400 }
      );
    }

    if ((typeof stepId === 'string' && !!stepId) === (typeof assignmentId === 'string' && !!assignmentId) ||
        (rawStepId != null && stepId === undefined) ||
        (rawAssignmentId != null && assignmentId === undefined) ||
        (rawTaskIndex != null && (taskIndex === undefined || !Number.isInteger(taskIndex) || taskIndex < 0))) {
      return NextResponse.json({ error: 'Выберите задачу' }, { status: 400 });
    }

    progress({ stage: 'loading' });
    const readStarted = performance.now();
    let language: 'cpp' | 'python' = 'cpp';
    let testCases: TestCase[] = [];
    let maxScore = 10;
    let timeLimitMs = 2000;
    let targetLessonId: string | null = null;
    let manualReview = false;
    let examplesOnly = false;

    if (stepId) {
      const step = await db.lessonStep.findFirst({
        where: { id: stepId, orderIndex: { gte: 0 }, stepType: 'CODE_PRACTICE', ...publishedStepWhere },
        select: { id: true, quizData: true, lessonId: true,
          maxScore: true, timeLimitMs: true, testCases: true,
          lesson: { select: { module: { select: { course: { select: { slug: true } } } } } } },
      });

      if (!step) {
        return NextResponse.json({ error: 'Шаг урока не найден' }, { status: 404 });
      }

      const grading = readStepik(step.id, step.quizData)?.grading;
      examplesOnly = isStepikStep(step.id) && !step.id.startsWith('stepik-58852-') && grading === 'examples';
      if (isStepikStep(step.id) && grading !== 'verified' && !examplesOnly) {
        return NextResponse.json({ error: 'Для этого задания пока нет проверенного набора тестов' }, { status: 422 });
      }
      language = courseLanguage(step.lesson.module.course.slug);
      targetLessonId = step.lessonId;
      maxScore = step.maxScore;
      timeLimitMs = step.timeLimitMs;

      if (step.testCases) {
        try {
          const parsed = JSON.parse(step.testCases);
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].testCases) {
            const idx = typeof taskIndex === 'number' && taskIndex >= 0 && taskIndex < parsed.length ? taskIndex : 0;
            testCases = parsed[idx].testCases || [];
          } else {
            testCases = parsed;
          }
        } catch {
          testCases = [];
        }
      }
      if (examplesOnly) testCases = testCases.filter(test => !test.isHidden);
    } else if (assignmentId) {
      const assignment = await db.assignment.findFirst({
        where: { id: assignmentId, ...publishedAssignmentWhere },
        select: { groupId: true, maxScore: true, testCases: true, isAutoChecked: true,
          step: { select: { id: true, quizData: true, testCases: true, timeLimitMs:true } },
          module: { select: { course: { select: { slug: true } } } } },
      });

      if (!assignment ||
          (assignment.groupId && assignment.groupId !== user.groupId)) {
        return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
      }

      language = courseLanguage(assignment.module.course.slug);
      maxScore = assignment.maxScore;
      manualReview = !assignment.isAutoChecked;
      if (assignment.step) timeLimitMs = assignment.step.timeLimitMs;
      if (assignment.testCases) {
        try {
          const parsed = JSON.parse(assignment.testCases);
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].testCases) {
            const idx = typeof taskIndex === 'number' && taskIndex >= 0 && taskIndex < parsed.length ? taskIndex : 0;
            testCases = parsed[idx].testCases || [];
          } else {
            testCases = parsed;
          }
        } catch {
          testCases = [];
        }
      } else if (assignment.step?.testCases) {
        if (isStepikStep(assignment.step.id) && readStepik(assignment.step.id, assignment.step.quizData)?.grading !== 'verified') {
          return NextResponse.json({ error: 'Для этого задания пока нет проверенного набора тестов' }, { status: 422 });
        }
        try {
          const parsed = JSON.parse(assignment.step.testCases);
          if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].testCases) {
            const idx = typeof taskIndex === 'number' && taskIndex >= 0 && taskIndex < parsed.length ? taskIndex : 0;
            testCases = parsed[idx].testCases || [];
          } else {
            testCases = parsed;
          }
        } catch {
          testCases = [];
        }
      }
    }

    if (manualReview && assignmentId) {
      if (Buffer.byteLength(code) > 65_536) return NextResponse.json({ error: 'Код превышает 64 КБ' }, { status: 400 });
      const submission = await db.submission.create({
        data: { studentId: user.userId, assignmentId, code, language,
          status: 'PENDING', score: 0, executionTimeMs: 0 },
      });
      return NextResponse.json({ status: 'PENDING', score: 0, submissionId: submission.id,
        message: 'Решение отправлено преподавателю.' });
    }
    if (!Array.isArray(testCases) || testCases.length === 0) {
      return NextResponse.json({ error: 'Для задачи ещё нет проверочных тестов' }, { status: 422 });
    }
    if (Buffer.byteLength(code) > 65_536) {
      return NextResponse.json({ error: 'Код превышает 64 КБ' }, { status: 400 });
    }
    const dbRead = performance.now() - readStarted;
    const enqueued = performance.now();
    const response = await executionQueue.schedule(user.userId, signal, progress, async () => {
      const queue = performance.now() - enqueued;
      const result = await (language === 'python' ? submitPythonCode : submitCppCode)(
        code, testCases, maxScore, timeLimitMs, { owner: user.userId, progress, signal });
      if (signal.aborted) return NextResponse.json({ error: 'Проверка была отменена.' }, { status: 408 });
      if (examplesOnly) return executionJson({
        ...result, status: result.status === 'ACCEPTED' ? 'SAMPLES_PASSED' : result.status, score: 0,
      }, { auth, dbRead, queue, total: performance.now() - started });
      progress({ stage: 'saving' });
      const saveStarted = performance.now();

      // Save submission to database
      const submission = await db.submission.create({
        data: {
          studentId: user.userId,
          stepId: stepId || undefined,
          assignmentId: assignmentId || undefined,
          code,
          language,
          status: result.status,
          score: result.score || 0,
          executionTimeMs: result.executionTimeMs,
          compilerOutput: result.compilerOutput,
          testResults: result.testResults ? JSON.stringify(result.testResults) : null,
        },
      });

      const isAccepted = result.status === 'ACCEPTED';
      const unlockedAchievements: string[] = [];
      let lessonProgressInfo: Awaited<ReturnType<typeof refreshLessonProgress>> | null = null;
      let userCodeUpdatedAt: string | null = null;

      if (stepId) {
        const savedProgress = await db.$transaction(async tx => {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${JSON.stringify([user.userId, stepId])},0))::text`;
          // Check existing progress to never revoke already accepted step
          const existingProg = await tx.stepProgress.findUnique({
            where: {
              studentId_stepId: {
                studentId: user.userId,
                stepId,
              },
            },
          });

          const stepCompleted = existingProg?.isCompleted || isAccepted;

          // Update StepProgress
          return tx.stepProgress.upsert({
            where: {
              studentId_stepId: {
                studentId: user.userId,
                stepId,
              },
            },
            update: {
              isCompleted: stepCompleted,
              score: Math.max(existingProg?.score || 0, result.score || 0),
              lastCode: code,
              completedAt: stepCompleted ? (existingProg?.completedAt || new Date()) : undefined,
            },
            create: {
              studentId: user.userId,
              stepId,
              isCompleted: isAccepted,
              score: result.score || 0,
              lastCode: code,
              completedAt: isAccepted ? new Date() : undefined,
            },
          });
        });
        userCodeUpdatedAt = savedProgress.updatedAt.toISOString();

        if (targetLessonId) {
          lessonProgressInfo = await refreshLessonProgress(user.userId, targetLessonId);
        }
      }

      // Award Achievements
      if (language === 'cpp' && result.status !== 'COMPILATION_ERROR') {
        const firstCodeAch = await db.achievement.findUnique({ where: { code: 'FIRST_CODE' } });
        if (firstCodeAch) {
          const hasIt = await db.userAchievement.findUnique({
            where: { userId_achievementId: { userId: user.userId, achievementId: firstCodeAch.id } },
          });
          if (!hasIt) {
            await db.userAchievement.create({
              data: { userId: user.userId, achievementId: firstCodeAch.id },
            });
            unlockedAchievements.push(firstCodeAch.title);
          }
        }
      }

      if (isAccepted) {
        // Check total accepted submissions
        const acceptedCount = await db.submission.count({
          where: { studentId: user.userId, status: 'ACCEPTED', ...publishedSubmissionWhere },
        });

        if (acceptedCount >= 10) {
          const sol10 = await db.achievement.findUnique({ where: { code: 'SOLVER_10' } });
          if (sol10) {
            const hasIt = await db.userAchievement.findUnique({
              where: { userId_achievementId: { userId: user.userId, achievementId: sol10.id } },
            });
            if (!hasIt) {
              await db.userAchievement.create({
                data: { userId: user.userId, achievementId: sol10.id },
              });
              unlockedAchievements.push(sol10.title);
            }
          }
        }
      }

      const reward = isAccepted ? await db.studentReward.findUnique({where:{sourceSubmissionId:submission.id},select:{points:true}}) : null;
      return executionJson({
        ...result,
        rewardGranted: reward?.points ?? 0,
        submissionId: submission.id,
        userCodeUpdatedAt,
        lessonProgress: lessonProgressInfo,
        unlockedAchievements,
      }, { auth, dbRead, queue, persist: performance.now() - saveStarted, total: performance.now() - started });
    });
    return response ?? NextResponse.json({ error: 'Очередь проверки занята. Повторите через несколько секунд.' }, { status: 429 });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось проверить решение. Повторите попытку.' },
      { status: 500 }
    );
  }
}

