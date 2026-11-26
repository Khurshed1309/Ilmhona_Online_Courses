import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';
import { oldestGroupFirst } from '@/lib/teacher-scope';

import { CPP_COURSE } from '@/lib/courses';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const teacherGroup = await db.group.findFirst({
      where: { teacherId: user.userId },
      orderBy: oldestGroupFirst,
      include: {
        students: {
          where: { role: 'STUDENT' },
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
        step: { ...activeLessonStep, lesson: { module: { course: { slug, isPublished: true } } } },
      },
      select: {
        studentId: true,
        stepId: true,
      },
    });

    const lessonProgresses = await db.lessonProgress.findMany({
      where: { studentId: { in: studentIds }, isCompleted: true, lesson: { module: { course: { slug, isPublished: true } } } },
      select: { studentId: true, lessonId: true },
    });
    const completedLessonsSet = new Set(lessonProgresses.map(({ studentId, lessonId }) => `${studentId}:${lessonId}`));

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

        const totalSteps = les.totalSteps;
        const percent = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
        const isCompleted = completedLessonsSet.has(`${st.id}:${les.id}`) || (totalSteps > 0 && doneSteps === totalSteps);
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
  } catch (error) {
    console.error('teacher/matrix failed', error);
    return NextResponse.json({ error: 'Не удалось загрузить матрицу' }, { status: 500 });
  }
}
