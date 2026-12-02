import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, progressStepSelect, measureStudy, summarizeLessonProgress } from '@/lib/lesson-steps';
import bcrypt from 'bcryptjs';
import { normalizeLogin, validPassword } from '@/lib/account-login.cjs';
import { oldestGroupFirst } from '@/lib/teacher-scope';
import { publishedCourseWhere, publishedSubmissionWhere } from '@/lib/published-study';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const groups = await db.group.findMany({
      where: { teacherId: user.userId },
      orderBy: oldestGroupFirst,
      include: {
        students: {
          where: { role: 'STUDENT' },
          orderBy: { name: 'asc' },
          include: {
            submissions: {
              where: publishedSubmissionWhere,
              select: { id: true, status: true, score: true, createdAt: true },
            },
            lessonProgress: {
              where: { isCompleted: true, lesson: { module: { course: publishedCourseWhere } } },
              select: { lessonId: true },
            },
            stepProgress: {
              where: { isCompleted: true, step: { ...activeLessonStep, lesson: { module: { course: publishedCourseWhere } } } },
              select: { stepId: true, score: true },
            },
          },
        },
      },
    });

    const lesson = { module: { course: publishedCourseWhere } };
    const lessons = await db.lesson.findMany({
      where: lesson, select: { id: true, steps: { where: activeLessonStep, select: progressStepSelect } },
    });
    const available = lessons.map(item => ({ id: item.id, steps: item.steps.filter(countsTowardLesson) }))
      .filter(item => item.steps.length > 0);
    const totalLessons = available.length;
    const totalCourseSteps = available.reduce((sum, item) => sum + item.steps.length, 0);

    const catalogSteps = lessons.flatMap(item => item.steps);
    const group = groups[0];
    const students = groups.flatMap(group => group.students).sort((a,b) => a.name.localeCompare(b.name, 'ru')).map((s) => {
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
        login: s.login ?? s.email ?? '',
        isBlocked: s.isBlocked,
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
      group: group ? { id: group.id, name: 'Ученики Ilmhona' } : null,
      students,
    });
  } catch (error) {
    console.error('teacher/students failed', error);
    return NextResponse.json({ error: 'Не удалось обработать данные студента' }, { status: 500 });
  }
}

// Add new student directly to teacher's group
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { name, login: rawLogin, password } = (await req.json().catch(() => null)) ?? {};

    const login = normalizeLogin(rawLogin);
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 || !login || !validPassword(password)) {
      return NextResponse.json({ error: 'Укажите имя, логин (3–32 символа) и пароль (от 8 символов, до 72 байт)' }, { status: 400 });
    }

    const group = await db.group.findFirst({
      where: { teacherId: user.userId },
      orderBy: oldestGroupFirst,
    });

    if (!group) {
      return NextResponse.json({ error: 'Группа не найдена' }, { status: 404 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newStudent = await db.user.create({
      data: {
        name: name.trim(),
        login,
        passwordHash,
        role: 'STUDENT',
        groupId: group.id,
      },
      select: { id: true, name: true, login: true },
    });

    return NextResponse.json({ success: true, student: newStudent });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Этот логин уже занят. Существующий аккаунт не изменён.' }, { status: 409 });
    }
    console.error('Student creation failed', error);
    return NextResponse.json({ error: 'Не удалось добавить студента' }, { status: 500 });
  }
}

// Students are no longer detached from the only teacher. Block without deleting history instead.
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'TEACHER') return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
  return NextResponse.json({ error: 'Используйте блокировку аккаунта вместо исключения из группы.' }, { status: 410 });
}
