import { combineStudyCounts } from '@/lib/study-metrics';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, summarizeTrackedLesson, trackedProgressStepSelect } from '@/lib/lesson-steps';
import { CPP_COURSE, CPP_ACHIEVEMENT_CODES } from '@/lib/courses';
import { publishedCourseWhere, publishedStepWhere, publishedSubmissionWhere } from '@/lib/published-study';

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    const studentId = session.userId;
    const studentSteps = { studentId, step: publishedStepWhere };
    const studentSubmissions = { studentId, ...publishedSubmissionWhere };

    // 1. All modules with lessons and student's progress
    const modules = await db.module.findMany({
      where: { course: publishedCourseWhere },
      orderBy: [{ course: { title: 'asc' } }, { orderIndex: 'asc' }],
      include: {
        course: { select: { title: true, slug: true } },
        lessons: {
            where: { orderIndex: { gte: 0 } },
          include: {
            steps: { where: activeLessonStep, select: trackedProgressStepSelect(studentId) },
            progress: {
              where: { studentId },
              select: { isCompleted: true },
            },
          },
        },
      },
    });

    const weeklyProgress = modules.map((mod) => {
      const summaries = mod.lessons.map(les => summarizeTrackedLesson(les.steps, les.progress[0]?.isCompleted));
      const availableLessons = summaries.filter(lesson => lesson.totalSteps > 0);
      const completedLessons = availableLessons.filter(lesson => lesson.isCompleted).length;
      const totalLessons = availableLessons.length;
      const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      return {
        moduleId: mod.id,
        study: combineStudyCounts(summaries.map(lesson => lesson.study)),
        courseTitle: mod.course.title,
        weekNumber: mod.weekNumber,
        title: mod.title,
        totalLessons,
        completedLessons,
        percent,
      };
    });

    // 2. Total solved practice steps
    const completedPracticeCount = await db.stepProgress.count({
      where: {
        studentId,
        isCompleted: true,
        step: { stepType: 'CODE_PRACTICE', ...publishedStepWhere },
      },
    });

    // 3. Submissions summary
    const submissions = await db.submission.findMany({
      where: studentSubmissions,
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true, stepId: true, assignmentId: true, status: true, language: true,
        score: true, executionTimeMs: true, createdAt: true, teacherFeedback: true, teacherGrade: true,
        step: { select: { title: true, lessonId: true } },
        assignment: { select: { title: true } },
      },
    });

    const submissionCounts = await db.submission.groupBy({
      by: ['status'], where: studentSubmissions, _count: { _all: true },
    });
    const acceptedSubmissionsCount = submissionCounts.find(row => row.status === 'ACCEPTED')?._count._all ?? 0;
    const totalSubmissionsCount = submissionCounts.reduce((total, row) => total + row._count._all, 0);

    // 4. Achievements
    const cppPublished = modules.some(module => module.course.slug === CPP_COURSE);
    const achievementWhere = cppPublished ? {} : { code: { notIn: CPP_ACHIEVEMENT_CODES } };
    const allAchievements = await db.achievement.findMany({ where: achievementWhere });
    const userAchievements = await db.userAchievement.findMany({
      where: { userId: studentId, achievement: achievementWhere },
      select: { achievementId: true, unlockedAt: true },
    });

    const unlockedIds = new Set(userAchievements.map((ua) => ua.achievementId));

    const achievementsList = allAchievements.map((ach) => ({
      ...ach,
      isUnlocked: unlockedIds.has(ach.id),
      unlockedAt: userAchievements.find((ua) => ua.achievementId === ach.id)?.unlockedAt || null,
    }));

    // 5. Activity streak: a day counts if a step was completed or code was submitted
    const [stepDates, submissionDates] = await Promise.all([
      db.stepProgress.findMany({
        where: { ...studentSteps, completedAt: { not: null } },
        select: { completedAt: true },
      }),
      db.submission.findMany({
        where: studentSubmissions,
        select: { createdAt: true },
      }),
    ]);

    const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const activeDays = new Set([
      ...stepDates.map((p) => dayKey(p.completedAt as Date)),
      ...submissionDates.map((s) => dayKey(s.createdAt)),
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // A streak is still alive if the student was active yesterday but not yet today
    let streak = 0;
    const cursor = new Date(today);
    if (!activeDays.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    while (activeDays.has(dayKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }

    const lastWeek = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - 6 + i);
      return { date: d.toISOString(), active: activeDays.has(dayKey(d)), isToday: i === 6 };
    });

    // 6. XP = баллы за пройденные шаги; уровень растёт каждые XP_PER_LEVEL очков
    const XP_PER_LEVEL = 200;
    const xpAgg = await db.stepProgress.aggregate({
      where: { ...studentSteps, isCompleted: true },
      _sum: { score: true },
    });
    const xp = xpAgg._sum.score ?? 0;
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;

    // Overall course completion
    const totalCourseLessons = weeklyProgress.reduce((acc, w) => acc + w.totalLessons, 0);
    const completedCourseLessons = weeklyProgress.reduce((acc, w) => acc + w.completedLessons, 0);
    const overallPercent =
      totalCourseLessons > 0
        ? Math.round((completedCourseLessons / totalCourseLessons) * 100)
        : 0;

    return NextResponse.json({
      overallPercent,
      completedLessons: completedCourseLessons,
      totalLessons: totalCourseLessons,
      solvedTasks: completedPracticeCount,
      totalSubmissions: totalSubmissionsCount,
      acceptedSubmissions: acceptedSubmissionsCount,
      accuracyRate:
        totalSubmissionsCount > 0
          ? Math.round((acceptedSubmissionsCount / totalSubmissionsCount) * 100)
          : 0,
      weeklyProgress,
      study: combineStudyCounts(weeklyProgress.map(module => module.study)),
      streak,
      lastWeek,
      xp,
      level,
      xpPerLevel: XP_PER_LEVEL,
      achievements: achievementsList,
      recentSubmissions: submissions.map((s) => ({
        id: s.id,
        stepId: s.stepId,
        lessonId: s.step?.lessonId,
        assignmentId: s.assignmentId,
        title: s.step?.title || s.assignment?.title || 'Практическая задача',
        status: s.status,
        language: s.language,
        score: s.score,
        executionTimeMs: s.executionTimeMs,
        createdAt: s.createdAt,
        teacherFeedback: s.teacherFeedback,
        teacherGrade: s.teacherGrade,
      })),
    });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось загрузить успеваемость.' },
      { status: 500 }
    );
  }
}

