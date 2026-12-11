'use client';

import { mono } from '@/app/fonts';
import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Editor from '@monaco-editor/react';
import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { defineIlmhonaThemes } from '@/components/CodeEditor';
import { formatDateTime, initials } from '@/lib/format';
import { submissionStatus } from '@/lib/status';
import s from './review.module.css';

export default function TeacherReviewPage() {
  const params = useParams();
  const submissionId = params.submissionId as string;
  const { theme } = useTheme();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState('');
  const saving = useRef(false);

  const [grade, setGrade] = useState<number>(100);
  const [feedback, setFeedback] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    setData(null);
    fetch(`/api/teacher/review?id=${encodeURIComponent(submissionId)}`, { signal: controller.signal })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Не удалось загрузить отправку.');
        return data;
      })
      .then((json) => {
        if (json.submission && !controller.signal.aborted) {
          setData(json);
          setGrade(json.submission.teacherGrade ?? json.submission.score ?? 100);
          setFeedback(json.submission.teacherFeedback || '');
        }
      })
      .catch(error => { if (!controller.signal.aborted) setLoadError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [submissionId, attempt]);

  const handleSaveReview = async (targetStatus: 'ACCEPTED' | 'NEEDS_REVISION', action: 'review' | 'revoke' | 'restore' = 'review') => {
    if (saving.current) return;
    if (action === 'revoke') {
      if (!feedback.trim()) { setSaveError('Укажите причину аннулирования.'); return; }
      if (!window.confirm('Аннулировать зачёт и снять ' + data.reward.points + ' рейтинговых баллов? Повторные отправки не вернут баллы.')) return;
    }
    if (action === 'restore' && !window.confirm('Восстановить зачёт и вернуть ' + data.reward.revokedPoints + ' баллов?')) return;
    saving.current = true;
    setIsSaving(true);
    setSuccessMsg(false);
    setSaveError('');

    try {
      const res = await fetch('/api/teacher/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, grade: action === 'revoke' ? 0 : action === 'restore' ? 100 : Number(grade), feedback, status: targetStatus, action }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Не удалось сохранить рецензию.');
      setSuccessMsg(true);
      setTimeout(() => setSuccessMsg(false), 3000);
      setData((prev: any) => ({
        ...prev, reward: json.reward,
        submission: { ...prev.submission, ...json.submission },
      }));
      setGrade(json.submission.teacherGrade);
      setFeedback(json.submission.teacherFeedback || '');
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Не удалось сохранить рецензию.');
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  };

  if (loading) {
    return <PageSkeleton label="Загрузка решения" />;
  }

  if (!data?.submission) {
    return (
      <div className="empty" style={{ minHeight: '60vh', display: 'grid', placeContent: 'center', gap: 12 }}>
        <h2 className="h2" style={{ color: 'var(--text)' }}>Отправка не найдена</h2>
        {loadError && <LoadError message={loadError} onRetry={() => setAttempt(value => value + 1)} />}
        <Link href="/teacher/matrix" className="card-link">← К матрице</Link>
      </div>
    );
  }

  const sub = data.submission;
  const reward = data.reward;
  const status = reward?.locked ? { label: "Зачёт аннулирован", tag: "tag-danger" } : submissionStatus(sub.status);
  const passed = sub.testResults?.filter((t: any) => t.passed).length ?? 0;

  return (
    <div className="page page-wide">
      <Link href="/teacher/matrix" className="breadcrumb"><ArrowLeft size={15} /> Матрица</Link>
      <div className="page-head">
        <div>
          <span className="eyebrow">{sub.step?.lesson?.title || 'Урок'}</span>
          <h1 className="h1">{sub.step?.title || 'Решение'}</h1>
        </div>
        <span className={`tag ${status.tag}`}>{status.label}</span>
      </div>

      <div className={s.grid}>
        <section className={`card ${s.codeCard}`}>
          <div className={s.codeHead}>
            <div className="row gap-12">
              <span className="avatar" aria-hidden="true">{initials(sub.student.name)}</span>
              <span className={s.who}>
                <b>{sub.student.name}</b>
                <small>{sub.student.login ?? ''}</small>
              </span>
            </div>
            <span className="subtle" style={{ fontSize: 13.5, textAlign: 'right' }}>
              {formatDateTime(sub.createdAt)}<br />
              <span className="num">{sub.executionTimeMs} мс</span>
            </span>
          </div>

          <div className={s.monaco}>
            <Editor
              height="100%"
              language={sub.language === 'python' ? 'python' : 'cpp'}
              theme={theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark'}
              beforeMount={defineIlmhonaThemes}
              value={sub.code}
              loading={<pre tabIndex={0} aria-label="Код решения" style={{ margin: 0, padding: 16, maxHeight: '100%', overflow: 'auto' }}>{sub.code}</pre>}
              options={{
                readOnly: true,
                fontSize: 14,
                fontFamily: mono.style.fontFamily,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                padding: { top: 14, bottom: 14 },
              }}
            />
          </div>

          {sub.testResults?.length > 0 && (
            <div className={s.tests}>
              <h3 className={s.testsTitle}>Тесты: пройдено {passed} из {sub.testResults.length}</h3>
              {sub.testResults.map((tr: any) => (
                <div key={tr.testIndex} className={`${s.test} ${tr.passed ? '' : s.testErr}`}>
                  <span className={s.testHead}>
                    {tr.passed ? <CheckCircle2 size={15} className={s.ok} /> : <XCircle size={15} className={s.err} />}
                    Тест {tr.testIndex}{tr.isHidden && ' · скрытый'}
                    <span className="subtle num">{tr.executionTimeMs} мс</span>
                  </span>
                  {!tr.isHidden && (
                    <span className={s.testIo}>
                      <span>Ввод: <code>{tr.input || '(пусто)'}</code></span>
                      <span>Ожидалось: <code>{tr.expected}</code></span>
                      <span>Получено: <code className={tr.passed ? undefined : s.err}>{tr.actual}</code></span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card card-pad">
          <h2 className="h2">Рецензия</h2>
          <p className="muted" style={{ margin: '4px 0 20px', fontSize: 14.5 }}>
            Оценка от 0 до 100 не равна рейтинговым баллам. Аннулирование снимает зачёт и блокирует повторное начисление.
          </p>

          {reward && <div className={reward.locked ? "alert alert-danger" : "alert"} style={{ marginBottom: 16 }}>
            {reward.locked ? <><strong>Зачёт аннулирован · −{reward.revokedPoints} баллов</strong><p>{reward.reason}</p><p>Новые решения не восстанавливают баллы.</p></> : <strong>Начислено в рейтинг: {reward.points} баллов</strong>}
          </div>}
          {saveError && <p className="alert alert-danger" role="alert">{saveError}</p>}
          {successMsg && (
            <div className="alert alert-success" role="status" style={{ marginBottom: 16 }}>
              <CheckCircle2 /> Оценка и комментарий сохранены
            </div>
          )}

          <div className="stack gap-16">
            <div className="field">
              <label htmlFor="grade">Оценка от 0 до 100 (не рейтинг)</label>
              <input id="grade" className="input num" type="number" min={0} max={100}
                disabled={reward?.locked} value={grade} onChange={(e) => setGrade(Number(e.target.value))} />
            </div>

            <div className="field">
              <label htmlFor="feedback">Комментарий</label>
              <textarea id="feedback" className="input" rows={7}
                placeholder="Что получилось хорошо, что стоит исправить"
                value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            </div>

            {!reward?.locked ? <>
              <div className={s.actions}>
                <button type="button" disabled={isSaving} onClick={() => handleSaveReview('NEEDS_REVISION')} className="btn btn-warning">
                  <AlertTriangle /> На доработку
                </button>
                <button type="button" disabled={isSaving} onClick={() => handleSaveReview('ACCEPTED')} className="btn btn-success">
                  <CheckCircle2 /> Зачесть
                </button>
              </div>
              {reward?.points > 0 && <button type="button" disabled={isSaving} onClick={() => handleSaveReview('NEEDS_REVISION', 'revoke')} className="btn btn-danger">
                <XCircle /> Аннулировать зачёт и {reward.points} баллов
              </button>}
            </> : reward.canRestore ? <button type="button" disabled={isSaving} onClick={() => handleSaveReview('ACCEPTED', 'restore')} className="btn btn-success">
              <CheckCircle2 /> Восстановить зачёт и {reward.revokedPoints} баллов
            </button> : <p className="muted">Восстановить зачёт может только преподаватель, который его аннулировал.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
