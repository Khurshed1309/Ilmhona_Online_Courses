'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { readQuiz } from '@/lib/quizzes';

export async function saveMaterial(form: FormData) {
  const user = await getCurrentUser();
  if (user?.role !== 'TEACHER') redirect('/login');
  const field = (key: string) => String(form.get(key) ?? '').trim();
  const action = field('action'),
    id = field('course'),
    title = field('title'),
    description = field('description');
  const fail = (reason: string): never =>
    redirect('/teacher/studio?course=' + encodeURIComponent(id) + '&error=' + reason);
  if (action !== 'publish' && (!title || title.length > 180)) fail('title');
  if (description.length > 64000) fail('size');
  let courseId = id;
  if (action === 'course') {
    const lang = field('language') === 'cpp' ? 'cpp' : 'python';
    const c = await db.course.create({
      data: {
        authorId: user.userId,
        title,
        description,
        slug: `studio-${lang}-${randomUUID()}`,
        isPublished: false,
        duration: '',
        level: 'Авторский курс',
      },
    });
    courseId = c.id;
  } else {
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id},0))::text`;
      const course = await tx.course.findFirst({ where: { id, authorId: user.userId } });
      if (!course) fail('scope');
      if (action === 'metadata') {
        await tx.course.update({ where: { id }, data: { title, description } });
      } else if (action === 'publish') {
        const empty = await tx.module.count({
          where: {
            courseId: id,
            OR: [{ lessons: { none: {} } }, { lessons: { some: { steps: { none: {} } } } }],
          },
        });
        if (empty || !(await tx.module.count({ where: { courseId: id } }))) fail('empty');
        await tx.course.update({ where: { id }, data: { isPublished: true } });
      } else if (action === 'module') {
        const last = await tx.module.aggregate({ where: { courseId: id }, _max: { orderIndex: true } });
        const n = (last._max.orderIndex ?? 0) + 1;
        await tx.module.create({ data: { courseId: id, title, description, weekNumber: n, orderIndex: n } });
      } else if (action === 'lesson') {
        const moduleId = field('module');
        if (!(await tx.module.findFirst({ where: { id: moduleId, courseId: id } }))) fail('scope');
        const last = await tx.lesson.aggregate({ where: { moduleId }, _max: { orderIndex: true } });
        await tx.lesson.create({
          data: { moduleId, title, description, orderIndex: (last._max.orderIndex ?? 0) + 1 },
        });
      } else if (action === 'step') {
        const lessonId = field('lesson'),
          stepId = field('step'),
          stepType = field('kind');
        if (!(await tx.lesson.findFirst({ where: { id: lessonId, module: { courseId: id } } })))
          fail('scope');
        const old = stepId ? await tx.lessonStep.findFirst({ where: { id: stepId, lessonId } }) : null;
        if (
          (stepId && !old) ||
          (old && old.stepType !== stepType) ||
          !['THEORY', 'QUIZ', 'CODE_PRACTICE'].includes(stepType)
        )
          fail('scope');
        const points = Number(field('points')),
          checks = field('checks'),
          starterCode = field('starter');
        if (
          !description ||
          checks.length > 64000 ||
          starterCode.length > 64000 ||
          ![10, 20, 40, 80].includes(points)
        )
          fail('size');
        if (stepType === 'QUIZ' && !readQuiz(checks).length) fail('tests');
        if (stepType === 'CODE_PRACTICE') {
          let tests;
          try {
            tests = JSON.parse(checks);
          } catch {
            fail('tests');
          }
          if (
            !Array.isArray(tests) ||
            tests.length < 1 ||
            tests.length > 100 ||
            !tests.every(
              (t) =>
                t &&
                typeof t.input === 'string' &&
                typeof t.expectedOutput === 'string' &&
                typeof t.isHidden === 'boolean',
            )
          )
            fail('tests');
        }
        const payload = {
          title,
          content: description,
          stepType,
          rewardPointsOverride: points,
          starterCode: stepType === 'CODE_PRACTICE' ? starterCode : null,
          testCases: stepType === 'CODE_PRACTICE' ? checks : null,
          quizData: stepType === 'QUIZ' ? checks : null,
        };
        const history = old
          ? await tx.stepEdition.aggregate({ where: { stepId }, _max: { revision: true } })
          : null;
        const revision = (history?._max.revision ?? 0) + 1;
        if (old && Number(field('version')) !== revision - 1) fail('version');
        const last = await tx.lessonStep.aggregate({ where: { lessonId }, _max: { orderIndex: true } });
        const step = old
          ? await tx.lessonStep.update({ where: { id: stepId }, data: payload })
          : await tx.lessonStep.create({
              data: { ...payload, lessonId, orderIndex: (last._max.orderIndex ?? 0) + 1 },
            });
        await tx.stepEdition.create({ data: { stepId: step.id, revision, payload } });
      } else fail('scope');
    });
  }
  revalidatePath('/teacher/studio');
  redirect('/teacher/studio?course=' + encodeURIComponent(courseId) + '&saved=1');
}
