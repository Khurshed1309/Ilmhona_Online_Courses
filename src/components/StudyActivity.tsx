import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { useId } from 'react';
import { plural } from '@/lib/format';
import type { ActivityDay } from '@/lib/study-activity';
import s from './StudyActivity.module.css';

export type Activity = { rewardPoints?: number; goal: number; streak: number; today: ActivityDay; calendar: ActivityDay[] };
const dateLabel = new Intl.DateTimeFormat('ru-RU', { month: 'long', day: 'numeric', timeZone: 'UTC' });

export default function StudyActivity({ activity, variant }: { activity: Activity; variant?: 'dashboard' }) {
  const id = useId();
  const { goal, streak, today, calendar } = activity;
  return <section className={`card card-pad ${s.panel} ${variant === 'dashboard' ? s.dashboard : ''}`} aria-labelledby={id}>
    <h2 id={id}><CalendarDays size={20} aria-hidden /> Учебная активность</h2>
    <div className={s.summary}>
      <p><strong>{streak}</strong> {plural(streak, 'активный день подряд', 'активных дня подряд', 'активных дней подряд')}</p>
      <Link href="/account#profile" className="card-link">Изменить цель</Link>
    </div>
    <label className={s.goal}>
      <span>Цель на сегодня <strong>{today.steps} / {goal} {plural(goal, 'шаг', 'шага', 'шагов')}</strong></span>
      <progress value={Math.min(today.steps, goal)} max={goal} />
    </label>
    <h3>Последние 28 дней</h3>
    <ul className={s.calendar} aria-label="Календарь активности">
      {calendar.map(day => {
        const date = dateLabel.format(new Date(day.date + 'T00:00:00Z'));
        const label = `${date}${day.today ? ', сегодня' : ''}: шагов ${day.steps}, отправок ${day.submissions}`;
        return <li key={day.date} aria-label={label} title={label} data-level={day.steps >= goal ? 'goal' : day.steps + day.submissions ? 'active' : 'empty'} aria-current={day.today ? 'date' : undefined}>
          <time dateTime={day.date} aria-hidden>{Number(day.date.slice(-2))}</time>
        </li>;
      })}
    </ul>
    <p className={s.note}>День считается активным, если вы завершили шаг или отправили решение. Время Душанбе.</p>
  </section>;
}
