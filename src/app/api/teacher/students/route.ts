import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';
import bcrypt from 'bcryptjs';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const group = await db.group.findFirst({
      where: { teacherId: user.userId },
      include: {
        students: {
          orderBy: { name: 'asc' },
          include: {
            submissions: {
              select: { id: true, status: true, score: true, createdAt: true },
            },
            lessonProgress: {
              where: { isCompleted: true },
            },
            stepProgress: {
              where: { isCompleted: true, step: activeLessonStep },
            },
          },
        },
      },
    });

    const totalLessons = await db.lesson.count();
    const totalCourseSteps = await db.lessonStep.count({ where: activeLessonStep });

    const students = (group?.students || []).map((s) => {
      const completedLessons = s.lessonProgress.length;
      const completedSteps = s.stepProgress.length;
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
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// Add new student directly to teacher's group
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { name, email, password = 'student123' } = await req.json();

    if (!name || !email) {
      return NextResponse.json({ error: 'Укажите имя и email студента' }, { status: 400 });
    }

    const group = await db.group.findFirst({
      where: { teacherId: user.userId },
    });

    if (!group) {
      return NextResponse.json({ error: 'Группа не найдена' }, { status: 404 });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await db.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      // If user exists, attach to group
      await db.user.update({
        where: { id: existing.id },
        data: { groupId: group.id, groupCode: group.code },
      });
      return NextResponse.json({ success: true, message: 'Студент добавлен в группу' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newStudent = await db.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'STUDENT',
        groupId: group.id,
        groupCode: group.code,
      },
    });

    return NextResponse.json({ success: true, student: newStudent });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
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

    await db.user.update({
      where: { id: studentId },
      data: { groupId: null, groupCode: null },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

