import { isStepikStep, readStepik } from '@/lib/stepik';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';
import { cppRunnerBusy, submitCppCode, TestCase } from '@/lib/cpp-runner';
import { courseLanguage } from '@/lib/courses';
import { pythonRunnerBusy, submitPythonCode } from '@/lib/python-runner';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Требуется авторизация для отправки решения' },
        { status: 401 }
      );
    }

    let request;
    try {
      request = await req.json();
    } catch {
      return NextResponse.json({ error: 'Не удалось прочитать решение' }, { status: 400 });
    }
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return NextResponse.json({ error: 'Некорректный запрос проверки' }, { status: 400 });
    }
    const { code, stepId, assignmentId, taskIndex } = request;

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Код программы не передан' },
        { status: 400 }
      );
    }

    if ((typeof stepId === 'string' && !!stepId) === (typeof assignmentId === 'string' && !!assignmentId) ||
        (stepId != null && typeof stepId !== 'string') ||
        (assignmentId != null && typeof assignmentId !== 'string') ||
        (taskIndex != null && (!Number.isInteger(taskIndex) || taskIndex < 0))) {
      return NextResponse.json({ error: 'Выберите задачу' }, { status: 400 });
    }

    let language: 'cpp' | 'python' = 'cpp';
    let testCases: TestCase[] = [];
    let maxScore = 10;
    let timeLimitMs = 2000;
    let targetLessonId: string | null = null;

    if (stepId) {
      const step = await db.lessonStep.findUnique({
        where: { id: stepId },
        include: { lesson: { include: { module: { include: { course: true } } } } },
      });

      if (!step?.lesson.module.course.isPublished || step.orderIndex < 0 || step.stepType !== 'CODE_PRACTICE') {
        return NextResponse.json({ error: 'Шаг урока не найден' }, { status: 404 });
      }

      if (isStepikStep(step.id) && readStepik(step.id, step.quizData)?.grading !== 'verified') {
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
    } else if (assignmentId) {
      const assignment = await db.assignment.findUnique({
        where: { id: assignmentId },
        include: { step: true, module: { include: { course: true } } },
      });

      if (!assignment?.module.course.isPublished ||
          (assignment.groupId && assignment.groupId !== user.groupId)) {
        return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
      }

      language = courseLanguage(assignment.module.course.slug);
      maxScore = assignment.maxScore;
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

    if (!Array.isArray(testCases) || testCases.length === 0) {
      return NextResponse.json({ error: 'Для задачи ещё нет проверочных тестов' }, { status: 422 });
    }
    if (Buffer.byteLength(code) > 65_536) {
      return NextResponse.json({ error: 'Код превышает 64 КБ' }, { status: 400 });
    }
    if (pythonRunnerBusy() || (language === 'cpp' && cppRunnerBusy())) {
      return NextResponse.json({ error: 'Проверка занята. Повторите через несколько секунд.' }, { status: 429 });
    }
    const result = await (language === 'python' ? submitPythonCode : submitCppCode)(code, testCases, maxScore, timeLimitMs);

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
    let lessonProgressInfo: any = null;

    if (stepId) {
      // Check existing progress to never revoke already accepted step
      const existingProg = await db.stepProgress.findUnique({
        where: {
          studentId_stepId: {
            studentId: user.userId,
            stepId,
          },
        },
      });

      const stepCompleted = existingProg?.isCompleted || isAccepted;

      // Update StepProgress
      await db.stepProgress.upsert({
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

      // Recalculate LessonProgress
      if (targetLessonId) {
        const totalSteps = await db.lessonStep.count({
          where: { lessonId: targetLessonId, ...activeLessonStep },
        });

        const completedSteps = await db.stepProgress.count({
          where: {
            studentId: user.userId,
            step: { lessonId: targetLessonId, ...activeLessonStep },
            isCompleted: true,
          },
        });

        const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

        const previous = await db.lessonProgress.findUnique({
          where: { studentId_lessonId: { studentId: user.userId, lessonId: targetLessonId } },
          select: { isCompleted: true, completedAt: true },
        });
        const isCompleted = Boolean(previous?.isCompleted || percent === 100);
        const completedAt = isCompleted ? previous?.completedAt ?? new Date() : undefined;

        await db.lessonProgress.upsert({
          where: {
            studentId_lessonId: {
              studentId: user.userId,
              lessonId: targetLessonId,
            },
          },
          update: {
            percent,
            completedSteps,
            totalSteps,
            isCompleted,
            completedAt,
          },
          create: {
            studentId: user.userId,
            lessonId: targetLessonId,
            percent,
            completedSteps,
            totalSteps,
            isCompleted: percent >= 100,
            completedAt: percent >= 100 ? new Date() : undefined,
          },
        });

        lessonProgressInfo = {
          percent,
          completedSteps,
          totalSteps,
          isCompleted,
        };
      }
    }

    // Award Achievements
    if (result.status !== 'COMPILATION_ERROR') {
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
        where: { studentId: user.userId, status: 'ACCEPTED' },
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

    return NextResponse.json({
      ...result,
      submissionId: submission.id,
      lessonProgress: lessonProgressInfo,
      unlockedAchievements,
    });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось проверить решение. Повторите попытку.' },
      { status: 500 }
    );
  }
}

