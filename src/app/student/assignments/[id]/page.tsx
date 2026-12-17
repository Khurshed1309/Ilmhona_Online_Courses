'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import CodeEditor, { type TestCase } from '@/components/CodeEditor';
import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { authHref } from '@/lib/auth-return';

type Task = {
  id: string; title: string; description: string; language: 'python' | 'cpp';
  starterCode: string | null; lastCode: string | null;
  lastSubmittedAt: string | null; hasTests: boolean; testCases: TestCase[];
  isAutoChecked: boolean; stepId: string | null; lessonId: string | null;
  teacherFeedback: string | null; statusLabel: string;
};
export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [task, setTask] = useState<Task | null>(null);
  const [owner, setOwner] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [login, setLogin] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setLogin(false); setTask(null);
    Promise.all([
      fetch('/api/student/assignments?id=' + encodeURIComponent(id), { signal: controller.signal, cache: 'no-store' }),
      fetch('/api/auth/me', { signal: controller.signal, cache: 'no-store' }),
    ]).then(async ([response, auth]) => {
      if (response.status === 401 || !auth.ok) { setLogin(true); return; }
      const [data, identity] = await Promise.all([response.json(), auth.json()]);
      if (!response.ok) throw new Error(data.error || 'Не удалось получить задание.');
      if (!identity.user || identity.user.role !== 'STUDENT') { setLogin(true); return; }
      const found = (data.assignments as Task[]).find(item => item.id === id);
      if (!found) throw new Error('Задание не найдено или больше не доступно.');
      if (!controller.signal.aborted) { setTask(found); setOwner(identity.user.id); }
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Не удалось открыть задание.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, retry]);
  if (loading) return <PageSkeleton label="Загрузка задания" variant="lesson" />;
  if (login) return <main className="page page-narrow card card-pad">
    <h1 className="h2">Войдите, чтобы решить задание</h1>
    <Link className="btn btn-primary" href={authHref('login','/student/assignments/' + encodeURIComponent(id))}>Войти</Link>
  </main>;
  if (error || !task) return <main className="page page-narrow"><LoadError message={error || 'Задание недоступно'} onRetry={() => setRetry(x => x + 1)} /></main>;
  return <main className="page page-wide">
    <Link href="/student/assignments" className="breadcrumb">Все задания</Link>
    <div className="page-head"><div><h1 className="h1">{task.title}</h1>
      <p>{task.statusLabel} · {task.language === 'python' ? 'Python' : 'C++'}</p></div></div>
    <article className="card card-pad" style={{ marginBottom: 16, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
      {task.description || 'Условие задания не заполнено преподавателем.'}
      {task.teacherFeedback && <p className="alert alert-success">{task.teacherFeedback}</p>}
    </article>
    {!task.isAutoChecked && <p className="alert alert-success" role="status">Это задание проверяет преподаватель. Отправьте решение кнопкой «Проверить».</p>}
    {task.isAutoChecked && !task.hasTests && <p className="alert alert-danger" role="status">Преподаватель ещё не добавил проверочные тесты. Код можно написать и запустить; отправка на автопроверку пока недоступна.</p>}
    <section aria-label="Редактор решения" className="card" style={{ overflow: 'hidden' }}>
      <CodeEditor key={task.id} assignmentId={task.id} language={task.language} draftOwner={owner}
        starterCode={task.starterCode ?? undefined} initialCode={task.lastCode ?? task.starterCode ?? undefined}
        userCode={task.lastCode} userCodeUpdatedAt={task.lastSubmittedAt}
        testCases={task.testCases} canSubmit={!task.isAutoChecked || task.hasTests} inlineIO
        returnTo={'/student/assignments/' + encodeURIComponent(task.id)} />
    </section>
  </main>;
}
