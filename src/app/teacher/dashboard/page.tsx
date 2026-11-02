'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Grid3X3,
  Clock,
  ArrowRight,
  BookOpen,
  BarChart3,
} from 'lucide-react';

export default function TeacherDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/teacher/stats')
      .then((res) => res.json())
      .then((json) => setData(json))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: 'var(--bg)' }}>
        <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', padding: '32px 20px 60px' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Header Bar */}
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '24px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--text)' }}>ilm</span>
              <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--primary)' }}>hona</span>
              <span style={{ color: 'var(--border)' }}>|</span>
              <span style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '2px 8px',
                borderRadius: 5,
                background: 'rgba(168, 85, 247, 0.12)',
                color: '#7c3aed',
                border: '1px solid rgba(168, 85, 247, 0.25)',
              }}>
                Панель преподавателя
              </span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text)' }}>
              {data?.group?.name || 'Группа Ilmhona C++'}
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
              Инвайт-код для зачисления студентов в группу:{' '}
              <code style={{
                background: 'var(--surface-2)',
                padding: '2px 8px',
                borderRadius: 5,
                color: 'var(--primary-accessible)',
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                border: '1px solid var(--border)',
              }}>
                {data?.group?.code || 'CPP2026'}
              </code>
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link
              href="/teacher/matrix"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 16px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 700,
                textDecoration: 'none',
                background: 'var(--success)',
                color: '#ffffff',
                boxShadow: '0 2px 8px rgba(22,163,74,0.25)',
              }}
            >
              <Grid3X3 style={{ width: 15, height: 15 }} />
              <span>Сводная матрица</span>
            </Link>
            <Link
              href="/teacher/students"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 16px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
                textDecoration: 'none',
                background: 'var(--surface-2)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
              }}
            >
              <Users style={{ width: 15, height: 15 }} />
              <span>Студенты ({data?.totalStudents || 0})</span>
            </Link>
          </div>
        </div>

        {/* KPI Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
        }}>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Студентов в группе
            </span>
            <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--text)', fontFamily: 'var(--font-mono)' }}>
              {data?.totalStudents || 0}
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>активных учеников</p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Средний прогресс
            </span>
            <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>
              {data?.avgProgress || 0}%
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>по 24 темам курса</p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Решено C++ задач
            </span>
            <div style={{ fontSize: 26, fontWeight: 900, color: 'var(--primary-accessible)', fontFamily: 'var(--font-mono)' }}>
              {data?.totalSolvedTasks || 0}
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>успешных решений</p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Пройдено этапов
            </span>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#7c3aed', fontFamily: 'var(--font-mono)' }}>
              {data?.totalCompletedSteps || 0}
              <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 400 }}> / {data?.totalSteps || 384}</span>
            </div>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>интерактивных шагов</p>
          </div>
        </div>

        {/* 3 Main Action Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <Link
            href="/teacher/matrix"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 20,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              boxShadow: 'var(--shadow-sm)',
              transition: 'all 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(22,163,74,0.12)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Grid3X3 style={{ width: 18, height: 18 }} />
              </div>
              <ArrowRight style={{ width: 16, height: 16, color: 'var(--text-3)' }} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
              Сводная матрица (24 темы)
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
              Таблица успеваемости студентов по неделям и темам с отображением этапа остановки.
            </p>
          </Link>

          <Link
            href="/teacher/students"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 20,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              boxShadow: 'var(--shadow-sm)',
              transition: 'all 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(168,85,247,0.12)', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users style={{ width: 18, height: 18 }} />
              </div>
              <ArrowRight style={{ width: 16, height: 16, color: 'var(--text-3)' }} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
              Студенты и проверка кода
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
              Профили студентов, просмотр написанного ими исходного кода C++ и история тестов.
            </p>
          </Link>

          <Link
            href="/student/course"
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 20,
              textDecoration: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              boxShadow: 'var(--shadow-sm)',
              transition: 'all 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--accent-dim)', color: 'var(--primary-accessible)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BookOpen style={{ width: 18, height: 18 }} />
              </div>
              <ArrowRight style={{ width: 16, height: 16, color: 'var(--text-3)' }} />
            </div>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
              Учебные материалы курса
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
              Просмотр 24 интерактивных уроков: теория, код примеров, практические задачи и тесты.
            </p>
          </Link>
        </div>

        {/* Group Students Progress Overview */}
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          boxShadow: 'var(--shadow-sm)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
            <h2 style={{ fontSize: 15, fontWeight: 800, margin: 0, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 style={{ width: 18, height: 18, color: 'var(--primary-accessible)' }} />
              Успеваемость студентов группы
            </h2>
            <Link
              href="/teacher/students"
              style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--primary-accessible)', textDecoration: 'none' }}
            >
              Все профили студентов →
            </Link>
          </div>

          {data?.studentsProgress && data.studentsProgress.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.studentsProgress.map((st: any) => (
                <div
                  key={st.id}
                  style={{
                    background: 'var(--surface-2)',
                    padding: '12px 16px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                      {st.avatar ? (
                        <img src={st.avatar} alt={st.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Users style={{ width: 16, height: 16, color: 'var(--text-3)' }} />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 700, margin: 0, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.name}</p>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', margin: 0 }}>{st.email}</p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text)' }}>
                        {st.completedLessons} / 24 тем
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--text-3)', display: 'block' }}>
                        {st.completedSteps} этапов
                      </span>
                    </div>

                    <div style={{ width: 90 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 2 }}>
                        <span>Прогресс</span>
                        <span style={{ color: 'var(--success)', fontWeight: 700 }}>{st.percent}%</span>
                      </div>
                      <div style={{ width: '100%', height: 5, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                        <div
                          style={{ height: '100%', background: 'var(--success)', borderRadius: 3, width: `${st.percent}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href="/teacher/students"
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 600,
                        textDecoration: 'none',
                        background: 'var(--surface)',
                        color: 'var(--primary-accessible)',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <span>Профиль</span>
                      <ArrowRight style={{ width: 12, height: 12 }} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--text-3)', fontStyle: 'italic', margin: 0, textAlign: 'center', padding: '24px 0' }}>
              В группе пока нет студентов.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
