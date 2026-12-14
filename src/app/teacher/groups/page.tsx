import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { groupReport } from '@/lib/group-report';
import { publishedStepWhere } from '@/lib/published-study';
import { manageGroup } from './actions';
import styles from './groups.module.css';

const messages: Record<string, string> = {
  ok: 'Изменения сохранены.',
  deadline: 'Проверьте срок сдачи.',
  task: 'Для задачи нужны проверочные тесты.',
  last: 'Для записи новых учеников нужна хотя бы одна активная группа.',
  selection: 'Выберите от 1 до 500 доступных учеников.',
  name: 'Введите название длиной до 100 символов.',
  group: 'Эта группа недоступна.',
};
export default async function Groups({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const user = await getCurrentUser();
  if (user?.role !== 'TEACHER') redirect('/login');
  const groups = await db.group.findMany({
    where: { teacherId: user.userId },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      archivedAt: true,
      students: { where: { role: 'STUDENT' }, select: { id: true, name: true }, orderBy: { name: 'asc' } },
    },
  });
  const owner = await db.platformOwner.findUnique({ where: { id: 'owner' } });
  const unassigned =
    owner?.userId === user.userId
      ? await db.user.findMany({
          where: { groupId: null, role: 'STUDENT' },
          select: { id: true, name: true },
          orderBy: { name: 'asc' },
        })
      : [];
  const [report, tasks, editable, ranking, inactive, difficult] = await Promise.all([
    groupReport(user.userId),
    db.lessonStep.findMany({
      where: {
        ...publishedStepWhere,
        stepType: 'CODE_PRACTICE',
        orderIndex: { gte: 0 },
        testCases: { not: null },
      },
      orderBy: { title: 'asc' },
      select: { id: true, title: true },
    }),
    db.lessonStep.findMany({
      where: {
        AND: [
          publishedStepWhere,
          owner?.userId === user.userId ? {} : { lesson: { module: { course: { authorId: user.userId } } } },
        ],
        orderIndex: { gte: 0 },
        maxScore: { gt: 0 },
        stepType: { notIn: ['THEORY', 'VIDEO', 'SUMMARY'] },
      },
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    }),
    db.$queryRaw<{ groupId: string; name: string; place: number; points: number }[]>`
      SELECT * FROM (SELECT u."groupId",u.name,coalesce(sum(r.points),0)::int AS points,rank() OVER(PARTITION BY u."groupId" ORDER BY coalesce(sum(r.points),0) DESC)::int AS place
      FROM "User" u JOIN "Group" g ON g.id=u."groupId" LEFT JOIN "StudentReward" r ON r."studentId"=u.id
      WHERE g."teacherId"=${user.userId} AND u.role='STUDENT' GROUP BY u.id) ranked ORDER BY "groupId",place,name`,
    db.user.findMany({
      where: {
        group: { teacherId: user.userId },
        role: 'STUDENT',
        lastSeenAt: { lt: new Date(Date.now() - 14 * 86400000) },
      },
      select: { id: true, name: true, lastSeenAt: true },
      orderBy: { lastSeenAt: 'asc' },
      take: 50,
    }),
    db.$queryRaw<{ title: string; attempts: number; accepted: number }[]>`
      SELECT t.title,count(*)::int AS attempts,count(*) FILTER(WHERE s.status='ACCEPTED')::int AS accepted
      FROM "Submission" s JOIN "LessonStep" t ON t.id=s."stepId" JOIN "User" u ON u.id=s."studentId" JOIN "Group" g ON g.id=u."groupId"
      WHERE g."teacherId"=${user.userId} AND s.status<>'PENDING' GROUP BY t.id HAVING count(*)>=3
      ORDER BY count(*) FILTER(WHERE s.status='ACCEPTED')::numeric/count(*),count(*) DESC,t.title LIMIT 10`,
  ]);
  const result = (await searchParams).result;
  return (
    <section className="page" style={{ paddingBlock: 32 }}>
      <h1 className="h1">Учебные группы</h1>
      {result && <p className="alert alert-success" role="status">{messages[result]}</p>}
      <form action={manageGroup} className="rating-filters">
        <input type="hidden" name="action" value="create" />
        <label>
          Название новой группы
          <input name="name" required maxLength={100} />
        </label>
        <button className="btn btn-primary">Создать группу</button>
      </form>
      {groups.map((g) => (
        <details key={g.id}>
          <summary>
            {g.name} · {g.students.length} уч.{g.archivedAt && ' · Архив'}
          </summary>
          {!g.archivedAt && (
            <form action={manageGroup} className="rating-filters">
              <input type="hidden" name="group" value={g.id} />
              <label>
                Название
                <input name="name" defaultValue={g.name} required maxLength={100} />
              </label>
              <button className="btn" name="action" value="rename">
                Переименовать
              </button>
              <button className="btn" name="action" value="archive">
                Архивировать
              </button>
            </form>
          )}
          <ol>
            {ranking
              .filter((r) => r.groupId === g.id)
              .map((r, i) => (
                <li key={i} value={r.place}>
                  {r.name} · {r.points} баллов
                </li>
              ))}
          </ol>
        </details>
      ))}
      <section className="card card-pad">
        <h2 className="h2">Статистика групп</h2>
        <a className="card-link" href="/api/teacher/groups/report">Скачать CSV</a>
        {report.map((r) => (
          <p key={r.id}>
            <strong>{r.name}</strong> · учатся {r.students} · активны за 1 / 7 / 30 дней: {r.activeDay} /{' '}
            {r.activeWeek} / {r.activeMonth} · средний баланс {r.avgPoints} · принято {r.accepted} из{' '}
            {r.attempts} отправок.
          </p>
        ))}
      </section>
      <details>
        <summary>Задачи с наименьшей долей принятых решений</summary>
        {difficult.length ? (
          <ul>
            {difficult.map((r, i) => (
              <li key={i}>
                {r.title} · принято {r.accepted} из {r.attempts} (
                {Math.round((r.accepted / r.attempts) * 100)}%)
              </li>
            ))}
          </ul>
        ) : (
          <p>Нужно минимум три проверенные отправки по задаче.</p>
        )}
      </details>
      <details>
        <summary>Без посещений больше 14 дней</summary>
        {inactive.length ? (
          <ul>
            {inactive.map((u) => (
              <li key={u.id}>
                {u.name} · {u.lastSeenAt?.toLocaleDateString('ru-RU', { timeZone: 'Asia/Dushanbe' })}
              </li>
            ))}
          </ul>
        ) : (
          <p>Среди учеников с известной датой посещения таких пока нет.</p>
        )}
      </details>
      {editable.length > 0 && (
        <details>
          <summary>Сложность и баллы задач</summary>
          <form action={manageGroup} className="rating-filters">
            <input type="hidden" name="action" value="difficulty" />
            <label>
              Учебная задача
              <select name="step">
                {editable.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Баллы за первое решение
              <select name="points">
                {[10, 20, 40, 80].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <button className="btn">Сохранить сложность</button>
          </form>
        </details>
      )}
      <section className="card card-pad form-card">
        <h2 id="assign-task" className={`h2 ${styles.actionHeading}`}>Назначить задачу группе</h2>
        <form action={manageGroup} className="rating-filters">
          <input type="hidden" name="action" value="homework" />
          <label>
            Учебная группа
            <select name="group" required>
              {groups
                .filter((g) => !g.archivedAt)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Задача
            <select name="step" required>
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Сдать до (Душанбе)
            <input name="deadline" type="date" />
          </label>
          <button className="btn btn-secondary">Назначить</button>
        </form>
      </section>
      <section className="card card-pad form-card">
        <h2 id="move-students" className={`h2 ${styles.actionHeading}`}>Перевод учеников</h2>
        <form action={manageGroup} className={`rating-filters ${styles.moveForm}`}>
          <input type="hidden" name="action" value="move" />
          <fieldset>
            <legend>Ученики</legend>
            {[...groups, { id: 'none', name: 'Без группы', students: unassigned }]
              .filter((g) => g.students.length)
              .map((g) => (
                <details key={g.id}>
                  <summary>{g.name}</summary>
                  {g.students.map((s) => (
                    <label key={s.id} className={styles.studentChoice}>
                      <input type="checkbox" name="student" value={s.id} /> {s.name}
                    </label>
                  ))}
                </details>
              ))}
          </fieldset>
          <label>
            Куда перевести
            <select name="group" required>
              {groups
                .filter((g) => !g.archivedAt)
                .map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
            </select>
          </label>
          <button className="btn btn-secondary">Перевести</button>
        </form>
      </section>
    </section>
  );
}
