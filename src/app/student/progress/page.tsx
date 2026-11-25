'use client';

import { useState, useEffect } from 'react';
import { Award, Check, CheckCircle2, Send, Target } from 'lucide-react';
import { submissionStatus } from '@/lib/status';
import { formatDateTime } from '@/lib/format';
import s from './progress.module.css';

export default function StudentProgressPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/student/progress')
      .then((res) => res.json())
      .then((json) => setData(json))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading-screen"><div className="spinner" /></div>;
  }

  const stats = [
    { label: 'Пройдено уроков', value: data?.completedLessons ?? 0, suffix: ` / ${data?.totalLessons ?? 0}`, icon: Award, tile: '' },
    { label: 'Решено задач', value: data?.solvedTasks ?? 0, icon: CheckCircle2, tile: 'tile-mint' },
    { label: 'Точность решений', value: data?.accuracyRate ?? 0, suffix: '%', hint: 'доля принятых отправок', icon: Target, tile: 'tile-violet' },
    { label: 'Отправок кода', value: data?.totalSubmissions ?? 0, icon: Send, tile: 'tile-sun' },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="h1">Моя успеваемость</h1>
          <p>Пройденные уроки и результаты автоматической проверки кода.</p>
        </div>
      </div>

      <div className={`card ${s.stats}`}>
        {stats.map((st) => (
          <div key={st.label}>
            <span className={`icon-tile ${st.tile}`} style={{ marginBottom: 8 }}><st.icon /></span>
            <span className="stat-label">{st.label}</span>
            <span className="stat-value">{st.value}{st.suffix && <small>{st.suffix}</small>}</span>
            {st.hint && <span className="subtle" style={{ fontSize: 13 }}>{st.hint}</span>}
          </div>
        ))}
      </div>

      <div className={s.grid}>
        <section className="card card-pad">
          <h2 className="h2" style={{ marginBottom: 16 }}>По разделам</h2>
          <ul className={s.weeks}>
            {data?.weeklyProgress?.map((w: any) => {
              const complete = w.percent === 100;
              return (
                <li key={w.moduleId}>
                  <span className={`${s.node} ${complete ? s.nodeDone : w.completedLessons > 0 ? s.nodeStarted : ''}`}>
                    {complete ? <Check size={16} strokeWidth={3} /> : w.weekNumber}
                  </span>
                  <span className={s.weekText}>
                    <small className="muted">{w.courseTitle}</small>
                    <b>{w.title}</b>
                    <span className="progress progress-thin progress-success"><span style={{ width: `${w.percent}%` }} /></span>
                  </span>
                  <span className={s.weekCount}>{w.completedLessons} из {w.totalLessons}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="card">
          <div className="card-pad" style={{ paddingBottom: 8 }}>
            <h2 className="h2">Последние отправки</h2>
          </div>
          {data?.recentSubmissions?.length > 0 ? (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Задача</th><th>Результат</th><th style={{ textAlign: 'right' }}>Когда</th></tr>
                </thead>
                <tbody>
                  {data.recentSubmissions.map((sub: any) => {
                    const st = submissionStatus(sub.status);
                    return (
                      <tr key={sub.id}>
                        <td className={s.subTitle}>
                          {sub.title} <small className="muted">· {sub.language === 'python' ? 'Python' : 'C++'}</small>
                          {sub.teacherFeedback && <span className={s.feedback}>{sub.teacherFeedback}</span>}
                        </td>
                        <td><span className={`tag ${st.tag}`}>{st.label}</span></td>
                        <td className="subtle" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{formatDateTime(sub.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">Отправок пока нет.</div>
          )}
        </section>
      </div>
    </div>
  );
}
