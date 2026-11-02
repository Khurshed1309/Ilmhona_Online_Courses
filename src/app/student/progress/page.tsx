'use client';

import { useState, useEffect } from 'react';
import {
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  Award,
  TrendingUp,
} from 'lucide-react';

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
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: 'var(--bg)' }}>
        <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', padding: '32px 20px 60px' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Title */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--text)' }}>ilm</span>
            <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--primary)' }}>hona</span>
            <span style={{ color: 'var(--border)' }}>|</span>
            <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>Успеваемость</span>
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <BarChart3 style={{ width: 24, height: 24, color: 'var(--primary-accessible)' }} />
            Мой прогресс по курсу C++
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0' }}>
            Сводная информация об изучении 24 уроков и результатах автоматической проверки кода.
          </p>
        </div>

        {/* Metric Cards Row */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Общий прогресс курса</span>
            <p style={{ fontSize: 28, fontWeight: 900, margin: 0, color: 'var(--text)', fontFamily: 'var(--font-mono)' }}>{data?.overallPercent}%</p>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>
              {data?.completedLessons} из {data?.totalLessons || 24} уроков пройдено
            </p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Решено практических задач</span>
            <p style={{ fontSize: 28, fontWeight: 900, margin: 0, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>{data?.solvedTasks}</p>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>С вердиктом Accepted</p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Точность решений</span>
            <p style={{ fontSize: 28, fontWeight: 900, margin: 0, color: 'var(--primary-accessible)', fontFamily: 'var(--font-mono)' }}>{data?.accuracyRate}%</p>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>Процент верных попыток</p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>Всего отправок кода</span>
            <p style={{ fontSize: 28, fontWeight: 900, margin: 0, color: 'var(--text)', fontFamily: 'var(--font-mono)' }}>{data?.totalSubmissions}</p>
            <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>Попыток компиляции и проверки</p>
          </div>
        </div>

        {/* Weekly Breakdown Table */}
        <div style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: 24,
          boxShadow: 'var(--shadow-sm)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: 'var(--text)' }}>
            Прогресс по неделям обучения
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {data?.weeklyProgress?.map((w: any) => (
              <div
                key={w.weekNumber}
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 16,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 5,
                    background: w.percent === 100 ? 'rgba(22,163,74,0.12)' : 'var(--accent-dim)',
                    color: w.percent === 100 ? 'var(--success)' : 'var(--primary-accessible)',
                    border: w.percent === 100 ? '1px solid rgba(22,163,74,0.25)' : '1px solid rgba(0,168,232,0.25)',
                  }}>
                    Н{w.weekNumber}
                  </span>
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                      {w.title}
                    </h3>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                      {w.completedLessons} из {w.totalLessons} уроков пройдено
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 160 }}>
                  <div style={{ flex: 1, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        background: w.percent === 100 ? 'var(--success)' : 'var(--primary)',
                        borderRadius: 3,
                        width: `${w.percent}%`,
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                  <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text)' }}>
                    {w.percent}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
