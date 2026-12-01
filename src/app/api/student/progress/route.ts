import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    const studentId = session.userId;

    // Independent aggregates and lightweight projections; avoid fetching lesson steps
    // or source code/test payloads that the progress page never displays.
    const [
      modules, completedPracticeCount, submissions, submissionCounts,
      allAchievements, userAchievements, stepDates, submissionDates, xpAgg,
    ] = await Promise.all([
      db.module.findMany({
        where: { course: { isPublished: true } },
        orderBy: [{ course: { title: 'asc' } }, { orderIndex: 'asc' }],
        select: {
          id: true, title: true, weekNumber: true,
          course: { select: { title: true } },
          lessons: {
            select: {
              progress: { where: { studentId }, select: { isCompleted: true } },
            },
          },
        },
      }),
      db.stepProgress.count({
        where: { studentId, isCompleted: true, step: { stepType: 'CODE_PRACTICE' } },
      }),
      db.submission.findMany({
        where: { studentId },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true, status: true, language: true, score: true, executionTimeMs: true,
          createdAt: true, teacherFeedback: true, teacherGrade: true,
          step: { select: { title: true } },
          assignment: { select: { title: true } },
        },
      }),
      db.submission.groupBy({ by: ['status'], where: { studentId }, _count: { _all: true } }),
      db.achievement.findMany(),
      db.userAchievement.findMany({
        where: { userId: studentId },
        select: { achievementId: true, unlockedAt: true },
      }),
      db.stepProgress.findMany({
        where: { studentId, completedAt: { not: null } },
        select: { completedAt: true },
      }),
      db.submission.findMany({ where: { studentId }, select: { createdAt: true } }),
      db.stepProgress.aggregate({ where: { studentId, isCompleted: true }, _sum: { score: true } }),
    ]);

    const weeklyProgress = modules.map((mod) => {
      let completedLessons = 0;

      mod.lessons.forEach((les) => {
        if (les.progress[0]?.isCompleted) {
          completedLessons++;
        }
      });

      const totalLessons = mod.lessons.length;
      const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      return {
        moduleId: mod.id,
        courseTitle: mod.course.title,
        weekNumber: mod.weekNumber,
        title: mod.title,
        totalLessons,
        completedLessons,
        percent,
      };
    });

    const acceptedSubmissionsCount = submissionCounts.find(row => row.status === 'ACCEPTED')?._count._all ?? 0;
    const totalSubmissionsCount = submissionCounts.reduce((total, row) => total + row._count._all, 0);

    const unlocked = new Map(userAchievements.map(ua => [ua.achievementId, ua.unlockedAt]));
    const achievementsList = allAchievements.map(ach => ({
      ...ach,
      isUnlocked: unlocked.has(ach.id),
      unlockedAt: unlocked.get(ach.id) ?? null,
    }));

    // A day counts if a step was completed or code was submitted.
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
      streak,
      lastWeek,
      xp,
      level,
      xpPerLevel: XP_PER_LEVEL,
      achievements: achievementsList,
      recentSubmissions: submissions.map((s) => ({
        id: s.id,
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
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

