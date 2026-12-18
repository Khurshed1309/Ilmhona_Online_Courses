import { Award, ChevronLeft, ChevronRight, ListChecks, Search, Sparkles, Trophy } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import styles from './rating.module.css';

export const dynamic = 'force-dynamic';

type Row = { name: string; points: number; tasks: number; place: number; mine: boolean; position: number; section: 'results' | 'leaders' | 'mine' };
const number = new Intl.NumberFormat('ru-RU');

function Initials({ name }: { name: string }) {
  const letters = name.split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join('').toLocaleUpperCase('ru-RU');
  return <span className={styles.initials} aria-hidden="true">{letters}</span>;
}

export default async function Rating({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'STUDENT') redirect('/teacher/dashboard');

  const params = await searchParams;
  const scope = params.scope === 'group' ? 'group' : 'all';
  const days = params.period === '7' ? 7 : params.period === '30' ? 30 : 0;
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 60) : '';
  const page = typeof params.page === 'string' ? Math.max(1, Math.min(100000, parseInt(params.page, 10) || 1)) : 1;

  // The general standings show scores, not the names from another group.
  const rows = await db.$queryRaw<Row[]>`
    WITH totals AS (
      SELECT u.id, CASE
        WHEN u.id = ${user.userId} OR u."groupId" = ${user.groupId}
          THEN COALESCE(NULLIF(btrim(u.name), ''), 'Ученик')
        ELSE 'Ученик' END AS name,
        COALESCE(sum(r.points), 0)::int AS points, count(r.points)::int AS tasks
      FROM "User" u LEFT JOIN "StudentReward" r ON r."studentId" = u.id AND r.points > 0
        AND (${days}::int = 0 OR r."earnedAt" >= (now() AT TIME ZONE 'UTC') - make_interval(days => ${days}::int))
      WHERE u.role = 'STUDENT' AND NOT u."isBlocked" AND (${scope} = 'all' OR u."groupId" = ${user.groupId})
      GROUP BY u.id
    ), ranked AS (
      SELECT name, points, tasks, rank() OVER (ORDER BY points DESC)::int AS place,
        row_number() OVER (ORDER BY points DESC, lower(name), id)::int AS position, id = ${user.userId} AS mine
      FROM totals
    ), results AS (
      SELECT * FROM ranked WHERE strpos(lower(name), lower(${q})) > 0
      ORDER BY position LIMIT 51 OFFSET ${(page - 1) * 50}
    )
    SELECT *, 'results' AS section FROM results
    UNION ALL SELECT *, 'leaders' FROM ranked WHERE position <= 3 AND points > 0
    UNION ALL SELECT *, 'mine' FROM ranked WHERE mine
    ORDER BY position`;

  const me = rows.find(row => row.section === 'mine');
  const leaders = rows.filter(row => row.section === 'leaders');
  const results = rows.filter(row => row.section === 'results');
  const pageLink = (target: number) => '?' + new URLSearchParams({ scope, period: String(days), q, page: String(target) });
  const periodLabel = days ? `За ${days} дней` : 'За всё время';

  return (
    <section className={`page ${styles.page}`}>
      <header className={styles.hero}>
        <div>
          <h1>Рейтинг студентов</h1>
          <p>{scope === 'group' ? 'Моя группа' : 'Все ученики'} · {periodLabel}</p>
        </div>
        <Trophy aria-hidden="true" className={styles.heroIcon} />
      </header>

      {me && <dl className={styles.stats}>
        <div><dt><Award size={18} aria-hidden="true" /> Ваше место</dt><dd>{number.format(me.place)}</dd></div>
        <div><dt><Sparkles size={18} aria-hidden="true" /> Ваши баллы</dt><dd>{number.format(me.points)}</dd></div>
        <div><dt><ListChecks size={18} aria-hidden="true" /> Решено задач</dt><dd>{number.format(me.tasks)}</dd></div>
      </dl>}

      <form className={styles.filters} role="search" aria-label="Фильтры рейтинга">
        <label>Участники
          <select name="scope" defaultValue={scope}>
            <option value="all">Все ученики</option>
            <option value="group">Моя группа</option>
          </select>
        </label>
        <label>Период
          <select name="period" defaultValue={String(days)}>
            <option value="0">За всё время</option>
            <option value="7">За 7 дней</option>
            <option value="30">За 30 дней</option>
          </select>
        </label>
        <label>Поиск по имени
          <input name="q" type="search" defaultValue={q} placeholder="Имя ученика" maxLength={60} />
        </label>
        <button className="btn btn-primary"><Search size={17} aria-hidden="true" /> Показать</button>
      </form>

      {!q && page === 1 && leaders.length > 0 && <section className={styles.leaderSection} aria-labelledby="leader-title">
        <h2 id="leader-title">Лидеры рейтинга</h2>
        <ol className={styles.leaders}>
          {leaders.map(row => (
            <li key={row.position} data-place={row.place}>
              <span className={styles.medal}><Award size={16} aria-hidden="true" /> {row.place} место</span>
              <Initials name={row.name} />
              <strong className={styles.name}>{row.name}{row.mine && <span className={styles.you}>Вы</span>}</strong>
              <span className={styles.leaderPoints}>{number.format(row.points)} <small>баллов</small></span>
            </li>
          ))}
        </ol>
      </section>}

      <section className={styles.results} aria-labelledby="results-title">
        <h2 id="results-title">Результаты учеников</h2>
        {results.length ? (
          <table className={styles.table} aria-labelledby="results-title">
            <thead><tr><th scope="col">Место</th><th scope="col">Ученик</th><th scope="col">Задачи</th><th scope="col">Баллы</th></tr></thead>
            <tbody>
              {results.slice(0, 50).map(row => (
                <tr key={row.position} data-mine={row.mine || undefined}>
                  <td>{number.format(row.place)}</td>
                  <th scope="row"><span className={styles.identity}><Initials name={row.name} /><span className={styles.name}>{row.name}{row.mine && <span className={styles.you}>Вы</span>}</span></span></th>
                  <td>{number.format(row.tasks)}</td>
                  <td>{number.format(row.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className={styles.empty}>{q ? 'Ученики с таким именем не найдены.' : 'В выбранном рейтинге пока нет результатов.'}</p>}
        {(page > 1 || results.length > 50) && <nav className={styles.pagination} aria-label="Страницы рейтинга">
          {page > 1 && <Link href={pageLink(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Назад</Link>}
          {results.length > 50 && <Link href={pageLink(page + 1)}>Далее <ChevronRight size={16} aria-hidden="true" /></Link>}
        </nav>}
      </section>
    </section>
  );
}
