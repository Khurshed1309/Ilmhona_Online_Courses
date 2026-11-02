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

    // 1. All modules with lessons and student's progress
    const modules = await db.module.findMany({
      orderBy: { weekNumber: 'asc' },
      include: {
        lessons: {
          include: {
            steps: { select: { id: true } },
            progress: {
              where: { studentId },
            },
          },
        },
      },
    });

    const weeklyProgress = modules.map((mod) => {
      let totalSteps = 0;
      let completedLessons = 0;

      mod.lessons.forEach((les) => {
        totalSteps += les.steps.length;
        if (les.progress[0]?.isCompleted) {
          completedLessons++;
        }
      });

      const totalLessons = mod.lessons.length;
      const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

      return {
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
        step: { stepType: 'CODE_PRACTICE' },
      },
    });

    // 3. Submissions summary
    const submissions = await db.submission.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      include: {
        step: { select: { title: true } },
        assignment: { select: { title: true } },
      },
    });

    const acceptedSubmissionsCount = await db.submission.count({
      where: { studentId, status: 'ACCEPTED' },
    });

    const totalSubmissionsCount = await db.submission.count({
      where: { studentId },
    });

    // 4. Achievements
    const allAchievements = await db.achievement.findMany();
    const userAchievements = await db.userAchievement.findMany({
      where: { userId: studentId },
      include: { achievement: true },
    });

    const unlockedIds = new Set(userAchievements.map((ua) => ua.achievementId));

    const achievementsList = allAchievements.map((ach) => ({
      ...ach,
      isUnlocked: unlockedIds.has(ach.id),
      unlockedAt: userAchievements.find((ua) => ua.achievementId === ach.id)?.unlockedAt || null,
    }));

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
      achievements: achievementsList,
      recentSubmissions: submissions.map((s) => ({
        id: s.id,
        title: s.step?.title || s.assignment?.title || 'Практическая задача',
        status: s.status,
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

