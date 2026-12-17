import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import MarkdownView from '@/components/MarkdownView';
import { saveMaterial } from './actions';

const errors: Record<string, string> = {
  size: 'Проверьте длину материала и баллы.',
  scope: 'Этот материал недоступен.',
  title: 'Введите название до 180 символов.',
  tests: 'Проверьте формат вопросов или тестов.',
  empty: 'Добавьте хотя бы один раздел, урок и шаг. Заполните все пустые уроки.',
  version: 'Другой редактор уже сохранил изменения. Обновите страницу.',
};
type StepFields = {
  id: string;
  title: string;
  content: string;
  stepType: string;
  rewardPointsOverride: number | null;
  testCases: string | null;
  starterCode: string | null;
  quizData: string | null;
  editions: { revision: number }[];
};
function MaterialForm({
  action,
  course = '',
  moduleId = '',
  lesson = '',
  step,
  title = '',
  description = '',
}: {
  action: string;
  course?: string;
  moduleId?: string;
  lesson?: string;
  step?: StepFields;
  title?: string;
  description?: string;
}) {
  return (
    <form action={saveMaterial} className="studio-form">
      {Object.entries({
        action,
        course,
        module: moduleId,
        lesson,
        step: step?.id || '',
        version: step?.editions[0]?.revision || 0,
      }).map(([k, v]) => (
        <input type="hidden" name={k} value={v} key={k} />
      ))}
      <label>
        Название
        <input name="title" required maxLength={180} defaultValue={step?.title ?? title} />
      </label>
      <label>
        {action === 'step' ? 'Содержание (Markdown)' : 'Описание'}
        <textarea
          name="description"
          required={action === 'step'}
          defaultValue={step?.content ?? description}
          rows={action === 'step' ? 6 : 2}
        />
      </label>
      {action === 'course' && (
        <label>
          Язык
          <select name="language">
            <option value="python">Python</option>
            <option value="cpp">C++</option>
          </select>
        </label>
      )}
      {action === 'step' && (
        <>
          <label>
            Тип шага
            <select name="kind" defaultValue={step?.stepType || 'THEORY'}>
              {[
                ['THEORY', 'Теория'],
                ['QUIZ', 'Тест'],
                ['CODE_PRACTICE', 'Задача с кодом'],
              ]
                .filter(([k]) => !step || step.stepType === k)
                .map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Сложность задачи
            <select name="points" defaultValue={step?.rewardPointsOverride || 10}>
              {['Лёгкая · 10', 'Средняя · 20', 'Сложная · 40', 'Экспертная · 80'].map((v, i) => (
                <option key={v} value={10 * 2 ** i}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Начальный код
            <textarea name="starter" defaultValue={step?.starterCode || ''} />
          </label>
          <label>
            Проверочные данные (JSON)
            <textarea name="checks" defaultValue={step?.testCases || step?.quizData || ''} />
          </label>
          <details>
            <summary>Формат проверочных данных</summary>
            <p>Задача с кодом</p>
            <code>{'[{"input":"2","expectedOutput":"4","isHidden":false}]'}</code>
            <p>Тест</p>
            <code>{'[{"question":"2 + 2?","options":["3","4"],"correctIndex":1}]'}</code>
          </details>
        </>
      )}
      <button className="btn btn-primary">Сохранить</button>
    </form>
  );
}
export default async function Studio({
  searchParams,
}: {
  searchParams: Promise<{ course?: string; error?: string; saved?: string }>;
}) {
  const u = await getCurrentUser();
  if (u?.role !== 'TEACHER') redirect('/login');
  const params = await searchParams;
  const courses = await db.course.findMany({
    where: { authorId: u.userId },
    select: { id: true, title: true },
    orderBy: { title: 'asc' },
  });
  const course = params.course
    ? await db.course.findFirst({
        where: { id: params.course, authorId: u.userId },
        include: {
          modules: {
            orderBy: { orderIndex: 'asc' },
            include: {
              lessons: {
                orderBy: { orderIndex: 'asc' },
                include: {
                  steps: {
                    orderBy: { orderIndex: 'asc' },
                    include: {
                      editions: { orderBy: { revision: 'desc' }, take: 1, select: { revision: true } },
                    },
                  },
                },
              },
            },
          },
        },
      })
    : null;
  return (
    <section className="page page-narrow">
      <h1 className="h1">Мастерская курсов</h1>
      {params.error && <p className="alert alert-danger" role="alert">{errors[params.error]}</p>}
      {params.saved && <p className="alert alert-success" role="status">Изменения сохранены.</p>}
      <details>
        <summary>Создать курс</summary>
        <MaterialForm action="course" />
      </details>
      <nav aria-label="Авторские курсы">
        {courses.map((c) => (
          <p key={c.id}>
            <Link className="card-link" href={'?course=' + c.id}>{c.title}</Link>
          </p>
        ))}
      </nav>
      {course && (
        <>
          <h2 className="h2">{course.title}</h2>
          <p>{course.isPublished ? 'Опубликован' : 'Черновик'}</p>
          <details>
            <summary>Название и описание курса</summary>
            <MaterialForm
              action="metadata"
              course={course.id}
              title={course.title}
              description={course.description}
            />
          </details>
          <details>
            <summary>Добавить раздел</summary>
            <MaterialForm action="module" course={course.id} />
          </details>
          {course.modules.map((m) => (
            <section className="card card-pad studio-module" key={m.id}>
              <h3 className="h3">{m.title}</h3>
              <details>
                <summary>Добавить урок</summary>
                <MaterialForm action="lesson" course={course.id} moduleId={m.id} />
              </details>
              {m.lessons.map((l) => (
                <details key={l.id}>
                  <summary>{l.title}</summary>
                  {l.steps.map((s) => (
                    <details key={s.id}>
                      <summary>
                        {s.title} · редакция {s.editions[0]?.revision}
                      </summary>
                      <MarkdownView content={s.content} />
                      <MaterialForm action="step" course={course.id} lesson={l.id} step={s} />
                    </details>
                  ))}
                  <details>
                    <summary>Добавить шаг</summary>
                    <MaterialForm action="step" course={course.id} lesson={l.id} />
                  </details>
                </details>
              ))}
            </section>
          ))}
          {!course.isPublished && (
            <form action={saveMaterial}>
              <input type="hidden" name="course" value={course.id} />
              <button className="btn btn-primary" name="action" value="publish">
                Опубликовать курс
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
