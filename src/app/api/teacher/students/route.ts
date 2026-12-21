import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, progressStepSelect, measureStudy, summarizeLessonProgress } from '@/lib/lesson-steps';
import bcrypt from 'bcryptjs';
import { normalizeLogin, validPassword } from '@/lib/account-login.cjs';
import { oldestGroupFirst, studentsOf } from '@/lib/teacher-scope';
import { toCsv } from '@/lib/csv';
import { publishedCourseWhere, publishedSubmissionWhere } from '@/lib/published-study';
import { startedCoursesByStudent } from '@/lib/started-courses';

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const lesson = { module: { course: publishedCourseWhere } };
    const [groups, lessons, submissionCounts] = await Promise.all([db.group.findMany({
      where: { teacherId: user.userId },
      orderBy: oldestGroupFirst,
      include: {
        students: {
          where: { role: 'STUDENT' },
          orderBy: { name: 'asc' },
          select: {
            id: true, name: true, login: true, email: true, isBlocked: true,
            avatar: true, bio: true, createdAt: true,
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
    }), db.lesson.findMany({
      where: { ...lesson, orderIndex: { gte: 0 } }, select: { id: true, module: { select: { courseId: true } }, steps: { where: activeLessonStep, select: progressStepSelect } },
    }), db.submission.groupBy({
      by: ['studentId', 'status'],
      where: { student: studentsOf(user.userId), ...publishedSubmissionWhere },
      _count: { _all: true },
    })]);
    const countsByStudent = new Map<string, { total: number; accepted: number }>();
    for (const row of submissionCounts) {
      const counts = countsByStudent.get(row.studentId) ?? { total: 0, accepted: 0 };
      counts.total += row._count._all;
      if (row.status === 'ACCEPTED') counts.accepted = row._count._all;
      countsByStudent.set(row.studentId, counts);
    }
    const started = await startedCoursesByStudent(groups.flatMap(group => group.students.map(student => student.id)));
    const lessonsByCourse = new Map<string, typeof lessons>();
    for (const item of lessons) {
      const items = lessonsByCourse.get(item.module.courseId) ?? [];
      items.push(item);
      lessonsByCourse.set(item.module.courseId, items);
    }
    const group = groups[0];
    const students = groups.flatMap(group => group.students).sort((a,b) => a.name.localeCompare(b.name, 'ru')).map((s) => {
      const personalLessons = [...(started.get(s.id) ?? [])].flatMap(courseId => lessonsByCourse.get(courseId) ?? []);
      const available = personalLessons.map(item => ({ id: item.id, steps: item.steps.filter(countsTowardLesson) }))
        .filter(item => item.steps.length > 0);
      const totalLessons = available.length;
      const totalCourseSteps = available.reduce((sum, item) => sum + item.steps.length, 0);
      const catalogSteps = personalLessons.flatMap(item => item.steps);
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
      const counts = countsByStudent.get(s.id);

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
        totalSubmissions: counts?.total ?? 0,
        acceptedSubmissions: counts?.accepted ?? 0,
      };
    });

    if (new URL(request.url).searchParams.get('format') === 'csv') {
      const rows = [
        ['Студент', 'Статус аккаунта', 'Прогресс (%)', 'Пройдено уроков', 'Принято решений', 'Всего отправок'],
        ...students.map(student => [
          student.name, student.isBlocked ? 'Заблокирован' : 'Активен',
          student.progressPercent, student.completedLessons, student.acceptedSubmissions, student.totalSubmissions,
        ]),
      ];
      return new Response(toCsv(rows), { headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="ilmhona-student-progress.csv"',
        'Cache-Control': 'private, no-store',
      } });
    }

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
      where: { teacherId: user.userId, archivedAt: null },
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

    console.info(JSON.stringify({ event: 'student_account_created', actor: user.userId, student: newStudent.id }));
    return NextResponse.json({ success: true, student: newStudent });
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Этот логин уже занят. Существующий аккаунт не изменён.' }, { status: 409 });
    }
    console.error('Student creation failed');
    return NextResponse.json({ error: 'Не удалось добавить студента' }, { status: 500 });
  }
}

// Students are no longer detached from the only teacher. Block without deleting history instead.
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'TEACHER') return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
  return NextResponse.json({ error: 'Используйте блокировку аккаунта вместо исключения из группы.' }, { status: 410 });
}
