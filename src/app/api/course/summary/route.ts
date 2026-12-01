import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';
import { summarizeLessonProgress } from '@/lib/course-summary';

// Only the fields needed by the student dashboard; no lesson content or test data.
export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  try {
    const user = await getCurrentUser();
    const catalog = await db.course.findMany({
      where: { isPublished: true },
      orderBy: { title: 'asc' },
      select: {
        slug: true,
        title: true,
        modules: {
          orderBy: { orderIndex: 'asc' },
          select: {
            lessons: {
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                title: true,
                _count: { select: { steps: { where: activeLessonStep } } },
                progress: user
                  ? {
                      where: { studentId: user.userId },
                      select: { isCompleted: true, percent: true, completedSteps: true },
                    }
                  : false,
              },
            },
          },
        },
      },
    });

    const courses = catalog.map(({ slug, title, modules }) => {
      const lessons = modules.flatMap(module => module.lessons.map(lesson => {
        const { totalSteps, completedSteps, isCompleted } = summarizeLessonProgress(
          lesson._count.steps, lesson.progress?.[0],
        );
        return { id: lesson.id, title: lesson.title, totalSteps, completedSteps, isCompleted };
      }));
      return {
        slug, title, lessons,
        totalLessons: lessons.length,
        completedLessons: lessons.filter(lesson => lesson.isCompleted).length,
      };
    });

    return NextResponse.json({ userId: user?.userId ?? null, courses }, { headers });
  } catch (error) {
    console.error('Course summary failed', error);
    return NextResponse.json({ error: 'Не удалось загрузить курсы' }, { status: 500, headers });
  }
}
