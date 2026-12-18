import { publishedCourseWhere } from '@/lib/published-study';
import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { assignmentsOf, oldestGroupFirst, studentsOf } from '@/lib/teacher-scope';
import { courseLanguage } from '@/lib/courses';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const assignments = await db.assignment.findMany({
      where: assignmentsOf(user.userId),
      orderBy: { createdAt: 'desc' },
      include: {
        module: { select: { id: true, weekNumber: true, title: true } },
        lesson: { select: { id: true, title: true } },
        submissions: {
          where: { student: studentsOf(user.userId) },
          select: {
            id: true,
            status: true,
            score: true,
            teacherGrade: true,
          },
        },
      },
    });

    const formatted = assignments.map((a) => {
      const totalSubs = a.submissions.length;
      const acceptedSubs = a.submissions.filter(
        (s) => s.status === 'ACCEPTED' || (s.teacherGrade && s.teacherGrade >= 60)
      ).length;

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        moduleId: a.moduleId,
        weekNumber: a.module?.weekNumber || 1,
        weekTitle: a.module?.title || '',
        lessonId: a.lessonId,
        lessonTitle: a.lesson?.title || 'Без привязки к уроку',
        deadline: a.deadline,
        maxScore: a.maxScore,
        isAutoChecked: a.isAutoChecked,
        totalSubmissions: totalSubs,
        acceptedSubmissions: acceptedSubs,
        createdAt: a.createdAt,
      };
    });

    return NextResponse.json({ assignments: formatted });
  } catch (error) {
    console.error('teacher/assignments failed', error);
    return NextResponse.json({ error: 'Не удалось обработать задание' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    // Validate before writing an assignment or storing a future grader input.
    const input = await readJson(req, 256 * 1024).catch(error => error);
    if (input instanceof RequestBodyTooLarge) {
      return NextResponse.json({ error: 'Превышен размер запроса.' }, { status: 413 });
    }
    const {
      title,
      description,
      moduleId,
      lessonId,
      groupId,
      deadline,
      maxScore = 100,
      isAutoChecked = true,
      starterCode,
      testCases = '[]',
    } = input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};

    let checks: unknown = testCases;
    if (typeof checks === 'string') {
      try { checks = JSON.parse(checks); }
      catch { return NextResponse.json({ error: 'Некорректные проверочные тесты.' }, { status: 400 }); }
    }
    if (!Array.isArray(checks) || checks.length > 128 || !checks.every(test => test &&
      typeof test === 'object' && typeof test.input === 'string' && typeof test.expectedOutput === 'string')) {
      return NextResponse.json({ error: 'Некорректные проверочные тесты.' }, { status: 400 });
    }

    if (typeof title !== 'string' || !title.trim() || title.length > 180
      || typeof moduleId !== 'string' || !moduleId || moduleId.length > 180
      || (description != null && (typeof description !== 'string' || description.length > 64000))
      || (groupId != null && (typeof groupId !== 'string' || groupId.length > 180))
      || (starterCode != null && (typeof starterCode !== 'string' || Buffer.byteLength(starterCode) > 65536))
      || typeof maxScore !== 'number' || !Number.isInteger(maxScore) || maxScore < 1 || maxScore > 1000
      || typeof isAutoChecked !== 'boolean'
      || (lessonId != null && lessonId !== '' && typeof lessonId !== 'string')
      || (deadline != null && deadline !== '' && (typeof deadline !== 'string' || !Number.isFinite(Date.parse(deadline))))) {
      return NextResponse.json({ error: 'Укажите название и выберите модуль' }, { status: 400 });
    }

    const group = await db.group.findFirst({
      where: { teacherId: user.userId, archivedAt: null, ...(groupId ? { id: groupId } : {}) },
      orderBy: oldestGroupFirst,
    });
    if (!group) return NextResponse.json({ error: 'Группа не найдена' }, { status: 404 });

    const module = await db.module.findFirst({
      where: { id: moduleId, course: publishedCourseWhere, ...(lessonId ? { lessons: { some: { id: lessonId } } } : {}) },
      select: { id: true, course: { select: { slug: true } } },
    });
    if (!module) return NextResponse.json({ error: 'Модуль или урок не найден' }, { status: 404 });

    const assignment = await db.assignment.create({
      data: {
        title: title.trim(),
        description: description || '',
        moduleId,
        lessonId: lessonId || null,
        groupId: group.id,
        deadline: deadline ? new Date(deadline) : null,
        maxScore,
        isAutoChecked,
        starterCode: starterCode ?? (courseLanguage(module.course.slug) === 'python'
          ? '# Напишите решение на Python\n'
          : '#include <iostream>\n\nint main() {\n    return 0;\n}'),
        testCases: JSON.stringify(checks),
      },
    });

    return NextResponse.json({ success: true, assignment });
  } catch (error) {
    console.error('teacher/assignments failed', error);
    return NextResponse.json({ error: 'Не удалось обработать задание' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get('id');

    if (!assignmentId) {
      return NextResponse.json({ error: 'ID задания не указан' }, { status: 400 });
    }

    const removed = await db.assignment.deleteMany({ where: { id: assignmentId, ...assignmentsOf(user.userId) } });
    if (!removed.count) return NextResponse.json({ error: 'Задание не найдено' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('teacher/assignments failed', error);
    return NextResponse.json({ error: 'Не удалось обработать задание' }, { status: 500 });
  }
}

