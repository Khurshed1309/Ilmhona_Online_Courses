'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
  MessageSquare,
  AlertTriangle,
  RotateCcw,
  User,
  ExternalLink,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export default function TeacherReviewPage() {
  const params = useParams();
  const router = useRouter();
  const submissionId = params.submissionId as string;
  const { theme } = useTheme();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Review Form
  const [grade, setGrade] = useState<number>(100);
  const [feedback, setFeedback] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  useEffect(() => {
    fetch(`/api/teacher/review?id=${submissionId}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.submission) {
          setData(json);
          setGrade(json.submission.teacherGrade ?? json.submission.score ?? 100);
          setFeedback(json.submission.teacherFeedback || '');
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [submissionId]);

  const handleSaveReview = async (targetStatus: 'ACCEPTED' | 'NEEDS_REVISION') => {
    setIsSaving(true);
    setSuccessMsg(false);

    try {
      const res = await fetch('/api/teacher/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId,
          grade: Number(grade),
          feedback,
          status: targetStatus,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setSuccessMsg(true);
        setTimeout(() => setSuccessMsg(false), 3000);
        setData((prev: any) => ({
          ...prev,
          submission: {
            ...prev.submission,
            teacherGrade: Number(grade),
            teacherFeedback: feedback,
            status: targetStatus,
          },
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: 'var(--bg)' }}>
        <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (!data?.submission) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: 'var(--bg)', color: 'var(--text)' }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>Отправка не найдена</h2>
        <Link href="/teacher/matrix" style={{ fontSize: 13, color: 'var(--primary-accessible)', textDecoration: 'none', fontWeight: 600 }}>
          ← Вернуться к сводной матрице
        </Link>
      </div>
    );
  }

  const sub = data.submission;

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Breadcrumb Header */}
      <div style={{
        borderBottom: '1px solid var(--border)',
        background: 'var(--surface)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 12,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link
            href="/teacher/matrix"
            style={{ fontSize: 12.5, color: 'var(--text-muted)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}
          >
            <ArrowLeft style={{ width: 14, height: 14 }} />
            Назад к матрице
          </Link>
          <span style={{ color: 'var(--border)' }}>/</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>
            Проверка C++ кода: {sub.student.name}
          </span>
          <span style={{
            fontSize: 11,
            fontWeight: 700,
            padding: '2px 8px',
            borderRadius: 5,
            background: sub.status === 'ACCEPTED' ? 'rgba(22,163,74,0.12)' : 'rgba(217,119,6,0.12)',
            color: sub.status === 'ACCEPTED' ? 'var(--success)' : 'var(--warning)',
            border: `1px solid ${sub.status === 'ACCEPTED' ? 'rgba(22,163,74,0.25)' : 'rgba(217,119,6,0.25)'}`,
          }}>
            {sub.status}
          </span>
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>Тема:</span>
          <strong style={{ color: 'var(--text)' }}>{sub.step?.lesson?.title || 'Урок C++'}</strong>
          <span style={{ color: 'var(--border)' }}>•</span>
          <span>{sub.step?.title}</span>
        </div>
      </div>

      {/* Main Workspace (Grid 12 cols: Code 7 cols, Review 5 cols) */}
      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))' }}>
        {/* Left Column: Monaco Code Viewer */}
        <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border)', background: 'var(--surface-3)' }}>
          {/* Student Info Top Bar */}
          <div style={{ padding: '12px 18px', background: 'var(--surface-2)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {sub.student.avatar ? (
                  <img src={sub.student.avatar} alt={sub.student.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <User style={{ width: 16, height: 16, color: 'var(--text-3)' }} />
                )}
              </div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, margin: 0, color: 'var(--text)' }}>{sub.student.name}</p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', margin: 0 }}>{sub.student.email}</p>
              </div>
            </div>

            <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
              <p style={{ margin: 0 }}>Отправлено: {new Date(sub.createdAt).toLocaleString('ru-RU')}</p>
              <p style={{ margin: 0, color: 'var(--text-3)' }}>Время: {sub.executionTimeMs} мс</p>
            </div>
          </div>

          {/* Monaco Editor (Read-Only) */}
          <div style={{ flex: 1, minHeight: 440, position: 'relative', background: theme === 'light' ? '#ffffff' : '#0b101c' }}>
            <Editor
              height="100%"
              language="cpp"
              theme={theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark'}
              value={sub.code}
              options={{
                readOnly: true,
                fontSize: 13,
                fontFamily: "'JetBrains Mono', Consolas, monospace",
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                padding: { top: 12, bottom: 12 },
              }}
            />
          </div>

          {/* Test Cases Results */}
          {sub.testResults && sub.testResults.length > 0 && (
            <div style={{ borderTop: '1px solid var(--border)', background: 'var(--surface-2)', padding: 14, maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h4 style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                Результаты тестов ({sub.testResults.filter((t: any) => t.passed).length}/{sub.testResults.length}):
              </h4>
              {sub.testResults.map((tr: any) => (
                <div
                  key={tr.testIndex}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 7,
                    fontSize: 12,
                    fontFamily: 'var(--font-mono)',
                    border: '1px solid',
                    background: tr.passed ? 'rgba(22,163,74,0.06)' : 'rgba(220,38,38,0.06)',
                    borderColor: tr.passed ? 'rgba(22,163,74,0.25)' : 'rgba(220,38,38,0.25)',
                    color: tr.passed ? 'var(--success)' : 'var(--danger)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'var(--font-sans)', fontWeight: 600, marginBottom: 4 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {tr.passed ? <CheckCircle2 style={{ width: 14, height: 14 }} /> : <XCircle style={{ width: 14, height: 14 }} />}
                      Тест #{tr.testIndex}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-3)' }}>{tr.executionTimeMs} мс</span>
                  </div>
                  {!tr.isHidden && (
                    <div style={{ fontSize: 11, display: 'flex', flexDirection: 'column', gap: 2, color: 'var(--text)' }}>
                      <div>Ввод: <span style={{ fontFamily: 'var(--font-mono)' }}>{tr.input || '(пусто)'}</span></div>
                      <div>Ожидалось: <span style={{ color: 'var(--success)' }}>{tr.expected}</span></div>
                      <div>Получено: <span style={{ color: tr.passed ? 'var(--success)' : 'var(--danger)' }}>{tr.actual}</span></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Review & Feedback Form */}
        <div style={{ padding: 24, background: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: 20, overflowY: 'auto' }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MessageSquare style={{ width: 18, height: 18, color: 'var(--primary-accessible)' }} />
              Рецензия преподавателя
            </h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '4px 0 0' }}>
              Оцените качество кода студента, укажите на ошибки и оставьте рекомендации.
            </p>
          </div>

          {successMsg && (
            <div style={{
              padding: '10px 14px',
              borderRadius: 8,
              background: 'rgba(22,163,74,0.1)',
              border: '1px solid rgba(22,163,74,0.3)',
              color: 'var(--success)',
              fontSize: 12.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
              <span>Оценка и комментарий успешно сохранены!</span>
            </div>
          )}

          <div style={{
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
                Итоговый балл (от 0 до 100)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  fontSize: 14,
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>
                Комментарий и обратная связь для студента
              </label>
              <textarea
                rows={5}
                placeholder="Напишите разбор решения: что сделано отлично, где можно улучшить структуру..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  resize: 'none',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 4 }}>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSaveReview('NEEDS_REVISION')}
                style={{
                  padding: '10px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 700,
                  border: '1px solid rgba(217,119,6,0.3)',
                  background: 'rgba(217,119,6,0.12)',
                  color: 'var(--warning)',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <AlertTriangle style={{ width: 14, height: 14 }} />
                <span>На доработку</span>
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSaveReview('ACCEPTED')}
                style={{
                  padding: '10px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 700,
                  border: '1px solid var(--success)',
                  background: 'var(--success)',
                  color: '#ffffff',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  boxShadow: '0 2px 8px rgba(22,163,74,0.25)',
                }}
              >
                <CheckCircle2 style={{ width: 14, height: 14 }} />
                <span>Зачесть работу</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
