import { listedCourseWhere, studyCourseViewerScope } from '@/lib/published-study';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, summarizeTrackedLesson, trackedProgressStepSelect } from '@/lib/lesson-steps';
import { combineStudyCounts } from '@/lib/study-metrics';

// One private response for the dashboard. Reuse the preview's credit-bearing
// step rules and historic completion logic; do not send quiz payloads or code.
export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const user = await getCurrentUser();
    const catalog = await db.course.findMany({
      where: { ...listedCourseWhere, ...studyCourseViewerScope(Boolean(user)) },
      orderBy: { title: 'asc' },
      select: {
        slug: true,
        title: true,
        modules: {
          orderBy: { orderIndex: 'asc' },
          select: {
            lessons: {
              where: { orderIndex: { gte: 0 } },
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                title: true,
                steps: { where: activeLessonStep, select: trackedProgressStepSelect(user?.userId) },
                progress: user ? {
                  where: { studentId: user.userId },
                  select: { isCompleted: true, completedAt: true },
                } : false,
              },
            },
          },
        },
      },
    });

    const courses = catalog.map(({ slug, title, modules }) => {
      const moduleSummaries = modules.map(module => ({
        lessons: module.lessons.map(lesson => {
          const progress = summarizeTrackedLesson(lesson.steps, lesson.progress?.[0]?.isCompleted);
          return {
            id: lesson.id, title: lesson.title, ...progress,
            completedAt: progress.isCompleted ? lesson.progress?.[0]?.completedAt ?? null : null,
          };
        }),
      }));
      const detailedLessons = moduleSummaries.flatMap(module => module.lessons);
      const study = combineStudyCounts(detailedLessons.map(lesson => lesson.study));
      const compactModules = moduleSummaries.map(module => ({
        lessons: module.lessons.map(({ study: _study, percent: _percent, status: _status, ...lesson }) => lesson),
      }));
      return {
        slug, title, study,
        totalLessons: detailedLessons.filter(lesson => lesson.totalSteps > 0).length,
        completedLessons: detailedLessons.filter(lesson => lesson.isCompleted).length,
        catalogLessonCount: detailedLessons.length,
        modules: compactModules,
        lessons: compactModules.flatMap(module => module.lessons.map(({ completedAt: _at, ...lesson }) => lesson)),
      };
    });
    return NextResponse.json({ userId: user?.userId ?? null, name: user?.name ?? null, groupId: user?.groupId ?? null, role: user?.role ?? null, courses }, { headers });
  } catch {
    console.error('Course summary failed');
    return NextResponse.json({ error: 'Не удалось загрузить курсы' }, { status: 500, headers });
  }
}
