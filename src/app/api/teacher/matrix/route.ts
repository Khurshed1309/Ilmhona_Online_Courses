import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';

import { CPP_COURSE } from '@/lib/courses';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const groups = await db.group.findMany({
      where: { teacherId: user.userId },
      include: {
        students: {
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
          },
        },
      },
    });

    const teacherGroup = groups[0];
    const students = teacherGroup?.students || [];
    const studentIds = students.map((s) => s.id);

    const slug = new URL(req.url).searchParams.get('course') || CPP_COURSE;
    const courses = await db.course.findMany({
      where: { isPublished: true },
      select: { slug: true, title: true },
      orderBy: { title: 'asc' },
    });
    const modules = await db.module.findMany({
      where: { course: { slug, isPublished: true } },
      orderBy: { orderIndex: 'asc' },
      include: {
        lessons: {
          orderBy: { orderIndex: 'asc' },
          include: {
            steps: {
              where: activeLessonStep,
              select: { id: true, title: true, stepType: true, orderIndex: true },
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
      },
    });

    const allLessons = modules.flatMap((m) =>
      m.lessons.map((les) => ({
        id: les.id,
        weekNumber: m.weekNumber,
        moduleTitle: m.title,
        title: les.title,
        orderIndex: les.orderIndex,
        totalSteps: les.steps.length,
        steps: les.steps,
      }))
    );

    // Fetch all step progress for all students
    const stepProgresses = await db.stepProgress.findMany({
      where: {
        studentId: { in: studentIds },
        isCompleted: true,
      },
      select: {
        studentId: true,
        stepId: true,
      },
    });

    // Set of completed step keys: `${studentId}:${stepId}`
    const completedSet = new Set(stepProgresses.map((sp) => `${sp.studentId}:${sp.stepId}`));

    // Build matrix for each student
    const finalMatrix = students.map((st) => {
      let completedLessons = 0;
      let totalCompletedSteps = 0;
      const lessonsMap: Record<string, any> = {};

      allLessons.forEach((les) => {
        let doneSteps = 0;
        let stoppedAt: string | null = null;

        for (const stp of les.steps) {
          if (completedSet.has(`${st.id}:${stp.id}`)) {
            doneSteps++;
            totalCompletedSteps++;
          } else if (!stoppedAt) {
            stoppedAt = stp.title;
          }
        }

        const totalSteps = les.totalSteps || 1;
        const percent = Math.round((doneSteps / totalSteps) * 100);
        const isCompleted = percent >= 100 || doneSteps === totalSteps;
        if (isCompleted) completedLessons++;

        const status = isCompleted ? 'COMPLETED' : doneSteps > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';

        lessonsMap[les.id] = {
          lessonId: les.id,
          completedSteps: doneSteps,
          totalSteps,
          percent,
          status,
          isCompleted,
          stoppedAt: isCompleted ? 'Завершён' : stoppedAt || 'Не начат',
        };
      });

      const totalLessonsCount = allLessons.length;
      const overallPercent = totalLessonsCount > 0 ? Math.round((completedLessons / totalLessonsCount) * 100) : 0;

      return {
        student: st,
        completedLessons,
        totalLessonsCount,
        totalCompletedSteps,
        overallPercent,
        lessons: lessonsMap,
      };
    });

    return NextResponse.json({
      courses,
      group: teacherGroup ? { id: teacherGroup.id, name: teacherGroup.name, code: teacherGroup.code } : null,
      lessons: allLessons.map((l) => ({
        id: l.id,
        weekNumber: l.weekNumber,
        moduleTitle: l.moduleTitle,
        title: l.title,
        totalSteps: l.totalSteps,
      })),
      matrix: finalMatrix,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
