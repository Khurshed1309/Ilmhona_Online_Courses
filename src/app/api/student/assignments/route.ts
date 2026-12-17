import { publicLessonTest, selectLessonTests } from '@/lib/lesson-test-suite';
import { publishedCourseWhere } from '@/lib/published-study';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { isStepikStep, readStepik } from '@/lib/stepik';
import { courseLanguage } from '@/lib/courses';

export async function GET(request: Request) {
  const detailId = new URL(request.url).searchParams.get('id');
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    const studentId = session.userId;
    const assignments = await db.assignment.findMany({
      where: {
        OR: session.groupId ? [{ groupId: session.groupId }, { groupId: null }] : [{ groupId: null }],
        module: { course: publishedCourseWhere },
        ...(detailId ? { id: detailId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        module: { select: { weekNumber: true, title: true, course: { select: { slug: true } } } },
        lesson: { select: { id: true, title: true } },
        step: { select: { id: true, title: true, testCases:true, quizData:true } },
        submissions: {
          where: { studentId },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const completed = await db.stepProgress.findMany({
      where:{studentId,isCompleted:true,stepId:{in:assignments.flatMap(a=>a.stepId && a.isAutoChecked && !a.testCases ? [a.stepId]:[])}},
      select:{stepId:true,score:true},
    });
    const stepScores = new Map(completed.map(p=>[p.stepId,p.score]));
    const revoked = await db.studentReward.findMany({
      where: { studentId, OR: [{ points: 0 }, { restoredAt: { not: null } }], taskKey: { in: assignments.map(a => a.stepId ? 'step:' + a.stepId : 'assignment:' + a.id) } },
      select: { taskKey: true, points: true, restoredAt: true, revocationReason: true },
    });
    const locks = new Map(revoked.map(r => [r.taskKey, r]));
    const now = new Date();

    const formatted = assignments.map((a) => {
      const canGrade = a.isAutoChecked && (a.testCases || !a.step || !isStepikStep(a.step.id)
        || readStepik(a.step.id, a.step.quizData)?.grading === 'verified');
      const tests = canGrade ? selectLessonTests(a.testCases || a.step?.testCases) : [];
      const lastSub = a.submissions[0];
      const isPastDeadline = a.deadline ? new Date(a.deadline) < now : false;

      let status = 'NOT_STARTED';
      let statusLabel = 'Не начато';
      let statusColor = 'gray';

      const stepScore = a.stepId && a.isAutoChecked && !a.testCases ? stepScores.get(a.stepId) : undefined;
      const moderation = locks.get(a.stepId ? 'step:' + a.stepId : 'assignment:' + a.id);
      const lock = moderation?.points === 0 ? moderation : null;
      const restored = Boolean(moderation?.points && moderation.restoredAt);
      if (lock) {
        status = 'NEEDS_REVISION';
        statusLabel = 'Зачёт аннулирован преподавателем';
        statusColor = 'amber';
      } else if (restored || (stepScore !== undefined && !lastSub)) {
        status='ACCEPTED';
        statusLabel='Выполнено';
        statusColor='emerald';
      } else if (lastSub) {
        if (lastSub.status === 'ACCEPTED' || (lastSub.teacherGrade && lastSub.teacherGrade >= 60)) {
          status = 'ACCEPTED';
          statusLabel = 'Выполнено';
          statusColor = 'emerald';
        } else if (lastSub.status === 'NEEDS_REVISION' || (lastSub.teacherFeedback && !lastSub.teacherGrade)) {
          status = 'NEEDS_REVISION';
          statusLabel = 'Требует исправления';
          statusColor = 'amber';
        } else if (lastSub.status === 'PENDING') {
          status = 'PENDING';
          statusLabel = 'Отправлено на проверку';
          statusColor = 'blue';
        } else {
          status = 'IN_PROGRESS';
          statusLabel = 'В процессе';
          statusColor = 'indigo';
        }
      } else if (isPastDeadline) {
        status = 'OVERDUE';
        statusLabel = 'Просрочено';
        statusColor = 'rose';
      }

      return {
        id: a.id,
        title: a.title,
        description: a.description,
        weekNumber: a.module?.weekNumber || 1,
        weekTitle: a.module?.title || '',
        lessonId: a.lessonId,
        stepId: a.stepId,
        language: courseLanguage(a.module.course.slug),
        starterCode: a.starterCode,
        lastCode: lastSub?.code ?? null,
        isAutoChecked: a.isAutoChecked,
        hasTests: tests.length > 0,
        ...(detailId ? { testCases: tests.map(publicLessonTest) } : {}),
        deadline: a.deadline,
        isPastDeadline,
        maxScore: a.maxScore,
        status,
        statusLabel,
        statusColor,
        score: lock ? 0 : restored ? a.maxScore : lastSub?.teacherGrade ?? lastSub?.score ?? stepScore ?? 0,
        teacherFeedback: lock ? 'Зачёт аннулирован. ' + (lock.revocationReason || '') : restored ? 'Зачёт восстановлен преподавателем.' : lastSub?.teacherFeedback || null,
        lastSubmittedAt: lastSub?.createdAt || null,
      };
    });

    return NextResponse.json({ assignments: formatted });
  } catch (error) {
    console.error('student/assignments failed', error);
    return NextResponse.json({ error: 'Не удалось загрузить задания' }, { status: 500 });
  }
}

