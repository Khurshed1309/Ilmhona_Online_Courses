import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { publishedSubmissionWhere } from '@/lib/published-study';
import { lessonStepHref } from '@/lib/lesson-address.cjs';

const statuses: Record<string, string> = {
  ACCEPTED: 'Принято',
  WRONG_ANSWER: 'Ответ отличается',
  COMPILATION_ERROR: 'Ошибка компиляции',
  TIME_LIMIT_EXCEEDED: 'Превышен лимит времени',
  RUNTIME_ERROR: 'Ошибка выполнения',
  PENDING: 'На проверке',
  NEEDS_REVISION: 'На доработку',
};
export default async function Attempts({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; filter?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'STUDENT') redirect('/teacher/dashboard');
  const params = await searchParams;
  const page = Math.max(1, Math.min(100000, Number.parseInt(params.page || '1', 10) || 1));
  const filter = Object.hasOwn(statuses, params.filter || '') ? params.filter : '';
  const rows = await db.submission.findMany({
    where: { studentId: user.userId, ...publishedSubmissionWhere, ...(filter ? { status: filter } : {}) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 26,
    skip: (page - 1) * 25,
    select: {
      id: true,
      score: true,
      status: true,
      code: true,
      createdAt: true,
      step: { select: { id: true, title: true, lessonId: true } },
      assignment: { select: { id: true, title: true } },
    },
  });
  const recentSteps = rows.flatMap((r) => (r.step && r.status !== 'ACCEPTED' ? [r.step.id] : []));
  const done = await db.stepProgress.findMany({
    where: { studentId: user.userId, isCompleted: true, stepId: { in: recentSteps } },
    select: { stepId: true },
  });
  const completed = new Set(done.map((r) => r.stepId));
  const review = rows.find(
    (r) => r.step && recentSteps.includes(r.step.id) && !completed.has(r.step.id),
  )?.step;
  const href = (n: number) => '?' + new URLSearchParams({ page: String(n), filter: filter || '' });
  return (
    <div className="page page-narrow">
      <h1 className="h1">Мои попытки</h1>
      {!filter && page === 1 && review && (
        <aside className="card card-pad">
          <h2 className="h2">Вернуться к задаче</h2>
          <p>В последних отправках этой задачи осталась ошибка.</p>
          <Link className="card-link" href={lessonStepHref(review.lessonId, review.id)}>
            {review.title}
          </Link>
        </aside>
      )}
      <form className="rating-filters">
        <label>
          Результат
          <select name="filter" defaultValue={filter}>
            <option value="">Все попытки</option>
            {Object.entries(statuses).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary">Показать</button>
      </form>
      {rows.length ? (
        rows.slice(0, 25).map((row) => (
          <details className="card card-pad attempt-card" key={row.id}>
            <summary>
              {row.step?.title ?? row.assignment?.title} · {statuses[row.status] ?? row.status}
            </summary>
            <p>
              {row.createdAt.toLocaleString('ru-RU', { timeZone: 'Asia/Dushanbe' })} · оценка {row.score}
            </p>
            <pre className="attempt-code">
              <code>{row.code}</code>
            </pre>
          </details>
        ))
      ) : (
        <p className="empty">Отправок с таким результатом пока нет.</p>
      )}
      <nav aria-label="Страницы истории">
        {page > 1 && <Link href={href(page - 1)}>Назад </Link>}
        {rows.length > 25 && <Link href={href(page + 1)}>Далее</Link>}
      </nav>
    </div>
  );
}
