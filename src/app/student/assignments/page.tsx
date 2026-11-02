'use client';

import Link from 'next/link';
import { BookOpen, Sparkles, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function StudentAssignmentsPage() {
  return (
    <div style={{ minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', padding: '48px 20px 80px' }}>
      <div style={{
        maxWidth: 760,
        margin: '0 auto',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 18,
        padding: '40px 32px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
        boxShadow: 'var(--shadow-md)',
      }}>
        <div style={{
          width: 56,
          height: 56,
          borderRadius: 14,
          background: 'var(--accent-dim)',
          border: '1px solid rgba(0,168,232,0.25)',
          color: 'var(--primary-accessible)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Sparkles style={{ width: 28, height: 28 }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 540 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--primary-accessible)' }}>
            Интерактивное обучение Ilmhona
          </span>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text)' }}>
            Задания теперь встроены прямо в уроки!
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
            Мы объединили теорию, примеры и практику в единый последовательный маршрут.
            Все задачи самостоятельной работы теперь находятся непосредственно внутри интерактивных этапов уроков.
          </p>
        </div>

        <div style={{
          background: 'var(--surface-2)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          textAlign: 'left',
          width: '100%',
          maxWidth: 480,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--success)' }}>
            <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
            <span>Каждая задача — интерактивный этап с редактором C++17</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--success)' }}>
            <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
            <span>Мгновенная проверка компилятором прямо в браузере</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: 'var(--success)' }}>
            <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
            <span>Автоматическое сохранение прогресса после каждого решения</span>
          </div>
        </div>

        <div>
          <Link
            href="/student/course"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '12px 24px',
              borderRadius: 10,
              fontSize: 13.5,
              fontWeight: 700,
              background: 'var(--primary)',
              color: '#ffffff',
              textDecoration: 'none',
              boxShadow: '0 4px 14px rgba(0, 168, 232, 0.28)',
            }}
          >
            <BookOpen style={{ width: 16, height: 16 }} />
            <span>Перейти к 24 темам курса</span>
            <ArrowRight style={{ width: 16, height: 16 }} />
          </Link>
        </div>
      </div>
    </div>
  );
}
