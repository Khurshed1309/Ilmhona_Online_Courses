import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep } from '@/lib/lesson-steps';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ разрешен только преподавателям' }, { status: 403 });
    }

    // 1. Get teacher groups
    const groups = await db.group.findMany({
      where: { teacherId: user.userId },
      include: {
        students: {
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
    const studentIds = teacherGroup ? teacherGroup.students.map((s) => s.id) : [];
    const totalStudents = studentIds.length;

    const totalCourseLessons = await db.lesson.count();
    const totalCourseSteps = await db.lessonStep.count({ where: activeLessonStep });

    // 2. Count solved tasks & completed steps
    const totalSolvedTasks = await db.submission.count({
      where: {
        studentId: { in: studentIds },
        status: 'ACCEPTED',
      },
    });

    const totalCompletedSteps = await db.stepProgress.count({
      where: {
        studentId: { in: studentIds },
        isCompleted: true,
        step: activeLessonStep,
      },
    });

    // 3. Calculate progress for each student
    const studentsProgress = await Promise.all(
      (teacherGroup?.students || []).map(async (st) => {
        const completedLessons = await db.lessonProgress.count({
          where: { studentId: st.id, isCompleted: true },
        });

        const completedSteps = await db.stepProgress.count({
          where: { studentId: st.id, isCompleted: true, step: activeLessonStep },
        });

        const percent = totalCourseLessons > 0
          ? Math.round((completedLessons / totalCourseLessons) * 100)
          : 0;

        const submissionsCount = await db.submission.count({
          where: { studentId: st.id, status: 'ACCEPTED' },
        });

        return {
          id: st.id,
          name: st.name,
          email: st.email,
          avatar: st.avatar,
          completedLessons,
          completedSteps,
          percent,
          submissionsCount,
          isLagging: percent < 30,
        };
      })
    );

    const avgProgress = studentsProgress.length > 0
      ? Math.round(studentsProgress.reduce((acc, s) => acc + s.percent, 0) / studentsProgress.length)
      : 0;

    return NextResponse.json({
      group: teacherGroup ? { id: teacherGroup.id, name: teacherGroup.name, code: teacherGroup.code } : null,
      totalStudents,
      totalLessons: totalCourseLessons,
      totalSteps: totalCourseSteps,
      totalSolvedTasks,
      totalCompletedSteps,
      avgProgress,
      studentsProgress,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
