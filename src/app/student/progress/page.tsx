'use client';

import StudyMetrics from '@/components/StudyMetrics';
import StudyActivity from '@/components/StudyActivity';
import { studyPercent } from '@/lib/study-metrics';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { lessonStepHref } from '@/lib/lesson-address.cjs';
import { Check } from 'lucide-react';
import { authHref } from '@/lib/auth-return';
import { submissionStatus } from '@/lib/status';
import { formatDateTime } from '@/lib/format';
import s from './progress.module.css';

export default function StudentProgressPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setNeedsLogin(false);
    setData(null);
    setLoading(true);
    fetch('/api/student/progress', { signal: controller.signal })
      .then((res) => {
        if (res.status === 401) {
          if (!controller.signal.aborted) setNeedsLogin(true);
          return null;
        }
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(value => { if (!controller.signal.aborted) setData(value); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  if (loading) {
    return <PageSkeleton label="Загрузка успеваемости" variant="table" />;
  }

  const stats = [
    { label: 'Пройдено уроков', value: data?.completedLessons ?? 0, suffix: ` / ${data?.totalLessons ?? 0}` },
    { label: 'Решено задач', value: data?.solvedTasks ?? 0 },
    { label: 'Точность решений', value: data?.accuracyRate ?? 0, suffix: '%', hint: 'доля принятых отправок' },
    { label: 'Отправок кода', value: data?.totalSubmissions ?? 0 },
  ];
  const sectionNumbers = new Map<string, number>();
  const sections = (data?.weeklyProgress ?? [])
    .filter((section: any) => section.totalLessons > 0 || section.study?.allSteps > 0)
    .map((section: any) => {
      const number = (sectionNumbers.get(section.courseTitle) ?? 0) + 1;
      sectionNumbers.set(section.courseTitle, number);
      return { ...section, number };
    });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="h1">Моя успеваемость</h1>
          <p>Пройденные уроки и результаты автоматической проверки кода.</p>
        </div>
      </div>

      {needsLogin ? <section className={`card card-pad ${s.signIn}`} aria-labelledby="progress-sign-in">
        <h2 id="progress-sign-in" className="h2">Войдите, чтобы видеть успеваемость</h2>
        <p>Результаты и прогресс сохраняются в вашем аккаунте. После входа вы вернётесь на эту страницу.</p>
        <div className={s.signInActions}>
          <Link href={authHref('login', '/student/progress')} className="btn btn-primary">Войти</Link>
          <Link href={authHref('register', '/student/progress')} className="btn btn-secondary">Создать аккаунт</Link>
          <Link href="/student/course" className="card-link">Посмотреть курсы</Link>
        </div>
      </section> : failed ? <LoadError message="Не удалось загрузить успеваемость." onRetry={() => setAttempt(value => value + 1)} /> : <>
      <dl className="statistics">
        {stats.map((st) => (
          <div key={st.label}>
            <dt>{st.label}</dt>
            <dd>{st.value}{st.suffix && <small>{st.suffix}</small>}</dd>
            {st.hint && <dd className="muted" style={{ fontSize: 13 }}>{st.hint}</dd>}
          </div>
        ))}
      </dl>

      <StudyMetrics study={data?.study} />
      {data?.activity && <div className={s.activity}><StudyActivity activity={data.activity} /></div>}
      <div className={s.grid}>
        <section className="card card-pad">
          <h2 className="h2" style={{ marginBottom: 16 }}>По разделам</h2>
          {!sections.length && <div className="empty">Вы ещё не начали ни одного курса. <Link href="/student/course" className="card-link">Выбрать курс</Link></div>}
          <ul className={s.weeks}>
            {sections.map((w: any) => {
              const percent = w.study ? studyPercent(w.study.completedAll, w.study.allSteps) : w.percent;
              const complete = percent === 100;
              return (
                <li key={w.moduleId}>
                  <span className={`${s.node} ${complete ? s.nodeDone : w.completedLessons > 0 ? s.nodeStarted : ''}`}>
                    {complete ? <Check size={16} strokeWidth={3} /> : w.number}
                  </span>
                  <span className={s.weekText}>
                    <small className="muted">{w.courseTitle}</small>
                    <b>{w.title}</b>
                    <StudyMetrics study={w.study} />
                    <span className="progress progress-thin progress-success"><span style={{ width: `${percent}%` }} /></span>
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
                          {sub.lessonId && sub.stepId ? <Link className="card-link" href={lessonStepHref(sub.lessonId, sub.stepId)}>{sub.title}</Link> : sub.assignmentId ? <Link className="card-link" href={`/student/assignments/${encodeURIComponent(sub.assignmentId)}`}>{sub.title}</Link> : sub.title} <small className="muted">· {sub.language === 'python' ? 'Python' : 'C++'}</small>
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
      </>}
    </div>
  );
}
