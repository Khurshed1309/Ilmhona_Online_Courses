'use client';

import Link from 'next/link';
import { lessonStepHref } from '@/lib/lesson-address.cjs';
import { useEffect, useState } from 'react';
import { authHref } from '@/lib/auth-return';
import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';

type Assignment = {
  id: string; title: string; description: string; weekTitle: string;
  lessonId: string | null; stepId: string | null;
  deadline: string | null; statusLabel: string; maxScore: number;
  teacherFeedback: string | null; isAutoChecked: boolean; hasTests: boolean;
};

export default function StudentAssignmentsPage() {
  const [items, setItems] = useState<Assignment[] | null>(null);
  const [error, setError] = useState('');
  const [login, setLogin] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setItems(null); setError(''); setLogin(false);
    fetch('/api/student/assignments', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (response.status === 401) { setLogin(true); return null; }
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Не удалось загрузить задания.');
        return data.assignments as Assignment[];
      })
      .then(value => { if (value && !controller.signal.aborted) setItems(value); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Ошибка загрузки'); });
    return () => controller.abort();
  }, [retry]);

  return <main className="page page-narrow">
    <div className="page-head"><div><h1 className="h1">Задания преподавателя</h1>
      <p>Условия, сроки и решения в одном месте.</p></div></div>
    {login ? <section className="card card-pad"><p>Войдите в аккаунт ученика, чтобы увидеть задания вашей группы.</p>
      <Link className="btn btn-primary" href={authHref('login','/student/assignments')}>Войти</Link></section>
      : error ? <LoadError message={error} onRetry={() => setRetry(v => v + 1)} />
      : !items ? <PageSkeleton label="Загрузка заданий" />
      : items.length === 0 ? <section className="card card-pad"><p>Преподаватель пока не назначил задания.</p>
        <Link href="/student/course" className="card-link">Перейти к курсу Python</Link></section>
      : <div style={{ display: 'grid', gap: 12 }}>
        {items.map(item => <article key={item.id} className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h2 className="h2">{item.title}</h2><span className="tag">{item.statusLabel}</span>
          </div>
          <p className="muted" style={{ margin: '8px 0 12px' }}>{item.weekTitle}{item.deadline ? ' · до ' + new Date(item.deadline).toLocaleDateString('ru-RU') : ''}</p>
          <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.description || 'Условие находится в задании.'}</p>
          {item.teacherFeedback && <p className="alert alert-success">{item.teacherFeedback}</p>}
          <Link className="btn btn-primary" href={item.lessonId && item.stepId
            ? lessonStepHref(item.lessonId, item.stepId)
            : '/student/assignments/' + encodeURIComponent(item.id)}>Открыть задание</Link>
        </article>)}
      </div>}
  </main>;
}
