'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Check, CheckCircle2, Flame, Swords, Target, Zap } from 'lucide-react';
import WeekPath, { PathWeek } from '@/components/WeekPath';
import { submissionStatus } from '@/lib/status';
import { formatDateTime, plural } from '@/lib/format';
import s from './dashboard.module.css';

interface NextLesson {
  id: string;
  title: string;
  weekNumber: number;
  completedSteps: number;
  totalSteps: number;
}

interface Boss {
  id: string;
  title: string;
  defeated: boolean;
  completedSteps: number;
  totalSteps: number;
}

interface DashboardData {
  name: string;
  groupName?: string;
  completedLessons: number;
  totalLessons: number;
  solvedTasks: number;
  accuracyRate: number;
  streak: number;
  xp: number;
  level: number;
  xpPerLevel: number;
  lastWeek: { date: string; active: boolean; isToday: boolean }[];
  recentSubmissions: { id: string; title: string; status: string; createdAt: string }[];
  weeks: PathWeek[];
  bosses: Boss[];
  nextLesson?: NextLesson;
}

const XP_PER_STEP = 10;

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [me, prog, course] = await Promise.all([
          fetch('/api/auth/me').then((r) => r.json()),
          fetch('/api/student/progress').then((r) => r.json()),
          fetch('/api/course').then((r) => r.json()),
        ]);

        const modules: any[] = course.course?.modules || [];

        // Следующий урок — первый незавершённый по порядку курса
        let nextLesson: NextLesson | undefined;
        for (const m of modules) {
          const l = m.lessons.find((les: any) => !les.isCompleted);
          if (l) {
            nextLesson = {
              id: l.id,
              title: l.title,
              weekNumber: m.weekNumber,
              completedSteps: l.completedSteps || 0,
              totalSteps: l.totalSteps || 16,
            };
            break;
          }
        }

        const weeks: PathWeek[] = modules.map((m) => {
          const isCurrent = m.weekNumber === nextLesson?.weekNumber;
          return {
            num: m.weekNumber,
            title: m.title,
            done: m.lessons.filter((l: any) => l.isCompleted).length,
            total: m.lessons.length,
            current: isCurrent,
            href: isCurrent && nextLesson ? `/student/lesson/${nextLesson.id}` : `/student/course#week-${m.weekNumber}`,
          };
        });

        // «Боссы недели» — уроки текущей недели: босс побеждён, когда урок пройден
        const currentModule = modules.find((m) => m.weekNumber === nextLesson?.weekNumber) || modules[modules.length - 1];
        const bosses: Boss[] = (currentModule?.lessons || []).map((l: any) => ({
          id: l.id,
          title: l.title,
          defeated: l.isCompleted,
          completedSteps: l.completedSteps || 0,
          totalSteps: l.totalSteps || 16,
        }));

        setData({
          name: me.user?.name || 'Студент',
          groupName: me.user?.group?.name,
          completedLessons: prog.completedLessons ?? 0,
          totalLessons: prog.totalLessons ?? 24,
          solvedTasks: prog.solvedTasks ?? 0,
          accuracyRate: prog.accuracyRate ?? 0,
          streak: prog.streak ?? 0,
          xp: prog.xp ?? 0,
          level: prog.level ?? 1,
          xpPerLevel: prog.xpPerLevel ?? 200,
          lastWeek: prog.lastWeek || [],
          recentSubmissions: prog.recentSubmissions || [],
          weeks,
          bosses,
          nextLesson,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) {
    return <div className="loading-screen"><div className="spinner" /></div>;
  }

  if (!data) {
    return <div className="empty">Не удалось загрузить кабинет. Обновите страницу.</div>;
  }

  const next = data.nextLesson;
  const firstName = data.name.split(' ')[0];
  const levelXp = data.xp % data.xpPerLevel;
  const reward = next ? (next.totalSteps - next.completedSteps) * XP_PER_STEP : 0;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          {data.groupName && <span className="eyebrow">{data.groupName}</span>}
          <h1 className="h1">С возвращением, {firstName}!</h1>
          <p>Пройдено {data.completedLessons} из {data.totalLessons} уровней. Каждый шаг приближает к финалу.</p>
        </div>
      </div>

      <div className={s.grid}>
        <div className={s.main}>
          {next ? (
            <Link href={`/student/lesson/${next.id}`} className={s.continue}>
              <span className={s.contTag}>Задание дня · неделя {next.weekNumber}</span>
              <span className={s.contTitle}>{next.title}</span>
              <span className={s.contBar}>
                <span style={{ width: `${Math.round((next.completedSteps / next.totalSteps) * 100)}%` }} />
              </span>
              <span className={s.contMeta}>
                <span>Шаг {Math.min(next.completedSteps + 1, next.totalSteps)} из {next.totalSteps}</span>
                <span className={s.contReward}><Zap size={15} /> +{reward} XP</span>
              </span>
              <span className={`btn btn-primary btn-lg ${s.contBtn}`}>
                {next.completedSteps > 0 ? 'Продолжить' : 'Начать'} <ArrowRight />
              </span>
            </Link>
          ) : (
            <div className={s.continue}>
              <span className={s.contTag}>Путь пройден</span>
              <span className={s.contTitle}>Все 24 уровня завершены!</span>
            </div>
          )}

          <section className={`card card-pad ${s.mapCard}`}>
            <div className="card-head">
              <h2 className="h2">Твой путь</h2>
              <Link href="/student/course" className="card-link">Все уроки <ArrowRight size={15} /></Link>
            </div>
            <WeekPath weeks={data.weeks} />
          </section>
        </div>

        <aside className={s.side}>
          <section className={`card card-pad ${s.levelCard}`}>
            <span className={s.levelBadge}>{data.level}</span>
            <div className={s.levelText}>
              <b>Уровень {data.level}</b>
              <span className="progress"><span style={{ width: `${(levelXp / data.xpPerLevel) * 100}%`, background: 'var(--violet)' }} /></span>
              <small>{levelXp} / {data.xpPerLevel} XP до уровня {data.level + 1}</small>
            </div>
          </section>

          <section className="card card-pad">
            <div className={s.cardTitle}>
              <span className="icon-tile tile-streak"><Flame /></span>
              <div>
                <b>{data.streak} {plural(data.streak, 'день', 'дня', 'дней')} подряд</b>
                <span className="subtle">{data.streak > 0 ? 'Пройди шаг сегодня, чтобы не потерять серию' : 'Пройди один шаг, чтобы начать серию'}</span>
              </div>
            </div>
            <div className={s.days}>
              {data.lastWeek.map((d) => (
                <div key={d.date} className={s.day}>
                  <span className={`${s.dayDot} ${d.active ? s.dayOn : ''} ${d.isToday ? s.dayToday : ''}`}>
                    {d.active ? <Flame size={16} /> : new Date(d.date).toLocaleDateString('ru-RU', { weekday: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className={s.stats}>
            <div className={`card ${s.stat}`}>
              <span className="icon-tile"><Zap /></span>
              <span className="stat-label">Опыт</span>
              <span className="stat-value">{data.xp}</span>
            </div>
            <div className={`card ${s.stat}`}>
              <span className="icon-tile tile-mint"><CheckCircle2 /></span>
              <span className="stat-label">Решено задач</span>
              <span className="stat-value">{data.solvedTasks}</span>
            </div>
            <div className={`card ${s.stat}`}>
              <span className="icon-tile tile-violet"><Target /></span>
              <span className="stat-label">Точность</span>
              <span className="stat-value">{data.accuracyRate}<small>%</small></span>
            </div>
            <div className={`card ${s.stat}`}>
              <span className="icon-tile tile-sun"><Award /></span>
              <span className="stat-label">Уровней</span>
              <span className="stat-value">{data.completedLessons}<small>/{data.totalLessons}</small></span>
            </div>
          </section>

          <section className="card card-pad">
            <div className={s.cardTitle}>
              <span className="icon-tile tile-coral"><Swords /></span>
              <div>
                <b>Боссы недели</b>
                <span className="subtle">Пройди урок, чтобы победить босса</span>
              </div>
            </div>
            <ul className={s.bosses}>
              {data.bosses.map((b) => (
                <li key={b.id}>
                  <Link href={`/student/lesson/${b.id}`} className={s.boss}>
                    <span className={b.defeated ? s.bossDone : s.bossIcon}>
                      {b.defeated ? <Check size={16} strokeWidth={3} /> : <Swords size={16} />}
                    </span>
                    <span className={s.bossTitle}>{b.title}</span>
                    <span className={b.defeated ? 'tag tag-success' : 'tag tag-danger'}>
                      {b.defeated ? 'Побеждён' : `${b.completedSteps}/${b.totalSteps}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="card card-pad">
            <div className="card-head">
              <h2 className="h2" style={{ fontSize: 16 }}>Последние решения</h2>
              <Link href="/student/progress" className="card-link">Все</Link>
            </div>
            {data.recentSubmissions.length > 0 ? (
              <ul className={s.subs}>
                {data.recentSubmissions.slice(0, 4).map((sub) => {
                  const st = submissionStatus(sub.status);
                  return (
                    <li key={sub.id}>
                      <span className={s.subTitle}>{sub.title}</span>
                      <span className={s.subMeta}>
                        <span className={`tag ${st.tag}`}>{st.label}</span>
                        <span className="subtle">{formatDateTime(sub.createdAt)}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="subtle" style={{ margin: 0 }}>Решений пока нет. Первая задача ждёт в уроке!</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
