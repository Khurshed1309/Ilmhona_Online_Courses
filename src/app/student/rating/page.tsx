import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
type Row = { alias: string; points: number; tasks: number; place: number; mine: boolean; matches: boolean };

export default async function Rating({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'STUDENT') redirect('/teacher/dashboard');
  const params = await searchParams;
  const scope = params.scope === 'group' ? 'group' : 'all';
  const days = params.period === '7' ? 7 : params.period === '30' ? 30 : 0;
  const q = String(params.q || '')
    .trim()
    .slice(0, 60);
  const page = Math.max(1, Math.min(100000, parseInt(params.page || '1', 10) || 1));
  const offset = (page - 1) * 50;
  const rows = await db.$queryRaw<Row[]>`
    WITH totals AS (
      SELECT u.id, 'Ученик ' || upper(substr(md5(u.id),1,10)) AS alias,
        coalesce(sum(r.points),0)::int AS points, count(r.points)::int AS tasks
      FROM "User" u LEFT JOIN "StudentReward" r ON r."studentId"=u.id
        AND (${days}::int=0 OR r."earnedAt" >= (now() AT TIME ZONE 'UTC') - make_interval(days => ${days}::int))
      WHERE u.role='STUDENT' AND NOT u."isBlocked" AND (${scope}='all' OR u."groupId"=${user.groupId})
      GROUP BY u.id
    ), ranked AS (
      SELECT *, rank() OVER (ORDER BY points DESC)::int AS place, id=${user.userId} AS mine FROM totals
    ), filtered AS (
      SELECT * FROM ranked WHERE strpos(lower(alias),lower(${q}))>0 ORDER BY place,alias,id LIMIT 51 OFFSET ${offset}
    )
    SELECT alias,points,tasks,place,mine,true AS matches FROM filtered
    UNION ALL SELECT alias,points,tasks,place,mine,false FROM ranked WHERE mine AND id NOT IN (SELECT id FROM filtered)
    ORDER BY matches DESC,place,alias`;
  const me = rows.find((r) => r.mine);
  const matches = rows.filter((r) => r.matches);
  const link = (p: number) => '?' + new URLSearchParams({ scope, period: String(days), q, page: String(p) });
  return (
    <section className="page" style={{ paddingBlock: 32 }}>
      <h1>Рейтинг студентов</h1>
      <p>
        {me
          ? `Ваше место — ${me.place}. Баллы за выбранный период — ${me.points}. Решено задач — ${me.tasks}.`
          : 'В выбранной группе пока нет результатов.'}
      </p>
      <form className="rating-filters">
        <label>
          Участники
          <select name="scope" defaultValue={scope}>
            <option value="all">Все ученики</option>
            <option value="group">Моя группа</option>
          </select>
        </label>
        <label>
          Период
          <select name="period" defaultValue={days}>
            <option value="0">За всё время</option>
            <option value="7">За 7 дней</option>
            <option value="30">За 30 дней</option>
          </select>
        </label>
        <label>
          Поиск по псевдониму
          <input name="q" defaultValue={q} maxLength={60} />
        </label>
        <button className="btn btn-primary">Показать</button>
      </form>
      {matches.length ? (
        <table className="rating-table">
          <caption>Результаты учеников</caption>
          <thead>
            <tr>
              <th>Место</th>
              <th>Ученик</th>
              <th>Задачи</th>
              <th>Баллы</th>
            </tr>
          </thead>
          <tbody>
            {matches.slice(0, 50).map((r) => (
              <tr key={r.alias} data-top={r.place <= 3 && r.points > 0}>
                <td>{r.place}</td>
                <th scope="row">
                  {r.alias}
                  {r.mine && ' (вы)'}
                </th>
                <td>{r.tasks}</td>
                <td>{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>По этим условиям учеников не найдено.</p>
      )}
      <nav aria-label="Страницы рейтинга">
        {page > 1 && <Link href={link(page - 1)}>Назад </Link>}
        {matches.length > 50 && <Link href={link(page + 1)}>Далее</Link>}
      </nav>
    </section>
  );
}
