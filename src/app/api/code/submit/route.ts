import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { submitCppCode, TestCase } from '@/lib/cpp-runner';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: 'Требуется авторизация для отправки решения' },
        { status: 401 }
      );
    }

    const { code, stepId, assignmentId, taskIndex, taskId } = await req.json();

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Код программы не передан' },
        { status: 400 }
      );
    }

    let testCases: TestCase[] = [];
    let maxScore = 10;
    let timeLimitMs = 2000;
    let targetLessonId: string | null = null;

    if (stepId) {
      const step = await db.lessonStep.findUnique({
        where: { id: stepId },
        include: { lesson: true },
      });

      if (!step) {
        return NextResponse.json({ error: 'Шаг урока не найден' }, { status: 404 });
      }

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
        include: { step: true },
      });

      if (!assignment) {
        return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
      }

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

    // Run tests in sandbox
    const result = await submitCppCode(code, testCases, maxScore, timeLimitMs);

    // Save submission to database
    const submission = await db.submission.create({
      data: {
        studentId: user.userId,
        stepId: stepId || undefined,
        assignmentId: assignmentId || undefined,
        code,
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
          where: { lessonId: targetLessonId },
        });

        const completedSteps = await db.stepProgress.count({
          where: {
            studentId: user.userId,
            step: { lessonId: targetLessonId },
            isCompleted: true,
          },
        });

        const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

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
            isCompleted: percent >= 100,
            completedAt: percent >= 100 ? new Date() : undefined,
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
          isCompleted: percent >= 100,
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
  } catch (error: any) {
    return NextResponse.json(
      { error: `Ошибка при отправке: ${error.message}` },
      { status: 500 }
    );
  }
}

