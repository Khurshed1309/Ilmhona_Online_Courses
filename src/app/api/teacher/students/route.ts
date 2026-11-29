import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, progressStepSelect, measureStudy, summarizeLessonProgress } from '@/lib/lesson-steps';
import { oldestGroupFirst, studentsOf } from '@/lib/teacher-scope';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const group = await db.group.findFirst({
      where: { teacherId: user.userId },
      orderBy: oldestGroupFirst,
      include: {
        students: {
          where: { role: 'STUDENT' },
          orderBy: { name: 'asc' },
          include: {
            submissions: {
              select: { id: true, status: true, score: true, createdAt: true },
            },
            lessonProgress: {
              where: { isCompleted: true, lesson: { module: { course: { isPublished: true } } } },
              select: { lessonId: true },
            },
            stepProgress: {
              where: { isCompleted: true, step: { ...activeLessonStep, lesson: { module: { course: { isPublished: true } } } } },
              select: { stepId: true, score: true },
            },
          },
        },
      },
    });

    const lesson = { module: { course: { isPublished: true } } };
    const lessons = await db.lesson.findMany({
      where: lesson, select: { id: true, steps: { where: activeLessonStep, select: progressStepSelect } },
    });
    const available = lessons.map(item => ({ id: item.id, steps: item.steps.filter(countsTowardLesson) }))
      .filter(item => item.steps.length > 0);
    const totalLessons = available.length;
    const totalCourseSteps = available.reduce((sum, item) => sum + item.steps.length, 0);

    const catalogSteps = lessons.flatMap(item => item.steps);
    const students = (group?.students || []).map((s) => {
      const doneSteps = new Set(s.stepProgress.map(progress => progress.stepId));
      const scores = new Map(s.stepProgress.map(row => [row.stepId, row.score]));
      const doneLessons = new Set(s.lessonProgress.map(progress => progress.lessonId));
      let completedLessons = 0;
      let completedSteps = 0;
      for (const item of available) {
        const progress = summarizeLessonProgress(item.steps, id => doneSteps.has(id), doneLessons.has(item.id));
        completedLessons += Number(progress.isCompleted);
        completedSteps += progress.completedSteps;
      }
      const progressPercent = totalCourseSteps > 0
        ? Math.round((completedSteps / totalCourseSteps) * 100)
        : totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;
      const acceptedSubmissions = s.submissions.filter((sub) => sub.status === 'ACCEPTED').length;

      return {
        id: s.id,
        name: s.name,
        email: s.email,
        avatar: s.avatar,
        bio: s.bio,
        createdAt: s.createdAt,
        progressPercent,
        study: measureStudy(catalogSteps, id => doneSteps.has(id), id => scores.get(id) ?? 0),
        completedLessons,
        totalLessons,
        completedSteps,
        totalSteps: totalCourseSteps,
        totalSubmissions: s.submissions.length,
        acceptedSubmissions,
      };
    });

    return NextResponse.json({
      group: group ? { id: group.id, name: group.name, code: group.code } : null,
      students,
    });
  } catch (error) {
    console.error('teacher/students failed', error);
    return NextResponse.json({ error: 'Не удалось обработать данные студента' }, { status: 500 });
  }
}

// Existing clients should guide teachers to the group invitation flow.
export async function POST() {
  const user = await getCurrentUser();
  if (user?.role !== 'TEACHER') return NextResponse.json({ error: 'Доступ запрещён.' }, { status: 403 });
  return NextResponse.json({ error: 'Передайте ученику код группы. Ученик зарегистрируется и подтвердит свою почту.' }, { status: 410 });
}

// Remove student from group
export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('id');

    if (!studentId) {
      return NextResponse.json({ error: 'ID студента не передан' }, { status: 400 });
    }

    const removed = await db.user.updateMany({
      where: { id: studentId, ...studentsOf(user.userId) },
      data: { groupId: null, groupCode: null },
    });

    if (!removed.count) return NextResponse.json({ error: 'Студент не найден' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('teacher/students failed', error);
    return NextResponse.json({ error: 'Не удалось обработать данные студента' }, { status: 500 });
  }
}

