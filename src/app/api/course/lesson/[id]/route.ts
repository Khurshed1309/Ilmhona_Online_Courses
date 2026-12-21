import { publicCodeTest, readActiveCodeTests } from '@/lib/active-code-tests';
import { publishedCourseWhere, studyCourseViewerScope } from '@/lib/published-study';
import { storedLessonId } from '@/lib/lesson-address.cjs';
import { combineStudyCounts } from '@/lib/study-metrics';
import { publicStepik } from '@/lib/stepik';
import { NextResponse } from 'next/server';
import { databaseUnavailableResponse } from '@/lib/database-unavailable';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, summarizeTrackedLesson, trackedProgressStepSelect } from '@/lib/lesson-steps';
import { readQuiz } from '@/lib/quizzes';
import { courseLanguage } from '@/lib/courses';

const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const lessonId = storedLessonId((await params).id);
    const user = await getCurrentUser();

    const lesson = await db.lesson.findFirst({
      where: {
        id: lessonId,
        orderIndex: { gte: 0 },
        module: { course: { ...publishedCourseWhere, ...studyCourseViewerScope(Boolean(user)) } },
      },
      include: {
        module: {
          include: {
            course: true,
          },
        },
        steps: {
          where: activeLessonStep,
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!lesson) {
      return NextResponse.json({ error: 'Урок не найден' }, { status: 404, headers });
    }

    // Fetch all course modules and lessons for left navigation sidebar
    const [allModulesRaw, stepProgresses, historicalProgress] = await Promise.all([
      db.module.findMany({
      where: { courseId: lesson.module.courseId },
      orderBy: { orderIndex: 'asc' },
      include: {
        lessons: {
            where: { orderIndex: { gte: 0 } },
          orderBy: { orderIndex: 'asc' },
          include: {
            steps: { where: activeLessonStep, select: trackedProgressStepSelect(user?.userId) },
            progress: user
              ? {
                  where: { studentId: user.userId },
                  select: { isCompleted: true, percent: true, completedSteps: true, totalSteps: true },
                }
              : false,
          },
        },
      },
      }),
      user ? db.stepProgress.findMany({
        where: { studentId: user.userId, stepId: { in: lesson.steps.map(step => step.id) } },
        select: { stepId: true, isCompleted: true, score: true, lastCode: true, updatedAt: true },
      }) : [],
      user && courseLanguage(lesson.module.course.slug) === 'python'
        ? db.stepProgress.count({
            where: { studentId: user.userId, isCompleted: true, step: { lessonId, orderIndex: { lt: 0 } } },
          })
        : 0,
    ]);

    const rewards = await db.$queryRaw<{key:string; points:number}[]>`
      SELECT key,points FROM reward_tasks WHERE key = ANY(${lesson.steps.map(step=>'step:'+step.id)}::text[])`;
    const points = new Map(rewards.map(r=>[r.key,r.points]));
    const revoked = user ? await db.studentReward.findMany({
      where: { studentId: user.userId, points: 0, taskKey: { in: lesson.steps.map(step => 'step:' + step.id) } },
      select: { taskKey: true, revocationReason: true },
    }) : [];
    const locks = new Map(revoked.map(r => [r.taskKey, r]));
    let totalLessonsCount = 0;
    let completedLessonsCount = 0;

    const allModules = allModulesRaw.map((m) => ({
      id: m.id,
      weekNumber: m.weekNumber,
      title: m.title,
      description: m.description,
      lessons: m.lessons.map((les) => {
        const progress = summarizeTrackedLesson(les.steps, les.progress?.[0]?.isCompleted);
        if (progress.totalSteps > 0) totalLessonsCount++;
        if (progress.isCompleted) completedLessonsCount++;

        return {
          id: les.id,
          title: les.title,
          orderIndex: les.orderIndex,
          ...progress,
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

    const progressMap = new Map(stepProgresses.map((progress) => [progress.stepId, progress]));

    const stepsWithProgress = lesson.steps.map(({ solutionCode, testCases, quizData, ...step }) => {
      const progress = progressMap.get(step.id);
      const stepik = publicStepik(step.id, quizData);
      const examplesOnly = !step.id.startsWith('stepik-58852-') && stepik?.grading === 'examples';
      const publicTests = step.stepType === 'CODE_PRACTICE'
        ? readActiveCodeTests(testCases, 0, examplesOnly).map(publicCodeTest) : [];
      return {
        ...step,
        rewardPoints: step.maxScore > 0 ? points.get('step:'+step.id) ?? 0 : 0,
        rewardRevoked: locks.has('step:' + step.id),
        rewardRevocationReason: locks.get('step:' + step.id)?.revocationReason ?? null,
        testCases: JSON.stringify(publicTests),
        stepik,
        progressEligible: countsTowardLesson({ ...step, quizData }),
        quizData: step.stepType === 'QUIZ'
          ? JSON.stringify(readQuiz(quizData).map(({ question, options, multiple, code }) => ({ question, options, multiple, code })))
          : null,
        hasSolution: Boolean(solutionCode),
        isCompleted: progress?.isCompleted ?? false,
        score: progress?.score ?? 0,
        userCode: progress?.lastCode ?? null,
        userCodeUpdatedAt: progress?.lastCode != null ? progress.updatedAt.toISOString() : null,
      };
    });

    return NextResponse.json({
      lesson: {
        id: lesson.id,
        title: lesson.title,
        description: lesson.description,
        estimatedMinutes: lesson.estimatedMinutes,
        orderIndex: lesson.orderIndex,
        courseSlug: lesson.module.course.slug,
        courseTitle: lesson.module.course.title,
        draftOwner: user?.userId,
        historicalProgress,
        language: courseLanguage(lesson.module.course.slug),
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
        study: combineStudyCounts(allModules.flatMap(module => module.lessons.map(lesson => lesson.study))),
        totalLessons: totalLessonsCount,
        completedLessons: completedLessonsCount,
        progressPercent:
          totalLessonsCount > 0
            ? Math.round((completedLessonsCount / totalLessonsCount) * 100)
            : 0,
        modules: allModules,
      },
    }, { headers });
  } catch (error) {
    const unavailable = databaseUnavailableResponse(error);
    if (unavailable) return unavailable;
    return NextResponse.json(
      { error: 'Не удалось загрузить урок.' },
      { status: 500, headers }
    );
  }
}
