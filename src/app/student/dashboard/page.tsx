'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  Play,
  Layers,
  Sparkles,
  Award,
} from 'lucide-react';

interface DashboardData {
  user: {
    name: string;
    email: string;
    group?: { name: string; code: string };
  };
  overallPercent: number;
  completedLessons: number;
  totalLessons: number;
  solvedTasks: number;
  totalPracticeSteps?: number;
  weeklyProgress: Array<{
    weekNumber: number;
    title: string;
    completedLessons: number;
    totalLessons: number;
    percent: number;
  }>;
  nextLesson?: {
    id: string;
    title: string;
    moduleTitle: string;
    completedSteps?: number;
    totalSteps?: number;
  };
}

export default function StudentDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [meRes, progRes, courseRes] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/student/progress'),
          fetch('/api/course'),
        ]);

        const me = await meRes.json();
        const prog = await progRes.json();
        const course = await courseRes.json();

        // Find next lesson to continue
        let nextL = null;
        if (course.course?.modules) {
          for (const m of course.course.modules) {
            for (const l of m.lessons) {
              if (!l.isCompleted) {
                nextL = {
                  id: l.id,
                  title: l.title,
                  moduleTitle: m.title,
                  completedSteps: l.completedSteps || 0,
                  totalSteps: l.totalSteps || 16,
                };
                break;
              }
            }
            if (nextL) break;
          }
        }

        setData({
          user: me.user,
          overallPercent: prog.overallPercent ?? 0,
          completedLessons: prog.completedLessons ?? 0,
          totalLessons: prog.totalLessons ?? 24,
          solvedTasks: prog.solvedTasks ?? prog.acceptedSubmissionsCount ?? 0,
          weeklyProgress: prog.weeklyProgress || [],
          nextLesson: nextL || (course.course?.modules?.[0]?.lessons?.[0] ? {
            id: course.course.modules[0].lessons[0].id,
            title: course.course.modules[0].lessons[0].title,
            moduleTitle: course.course.modules[0].title,
            completedSteps: course.course.modules[0].lessons[0].completedSteps || 0,
            totalSteps: course.course.modules[0].lessons[0].totalSteps || 16,
          } : undefined),
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: 'var(--surface-0)' }}>
        <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100%', background: 'var(--surface-0)', color: 'var(--text-1)', padding: '32px 20px 60px' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        
        {/* Welcome Banner */}
        <div style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '24px 28px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 20,
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--text-1)' }}>ilm</span>
              <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--accent)' }}>hona</span>
              <span style={{ color: 'var(--border)' }}>|</span>
              <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>
                Личный кабинет студента
              </span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text-1)' }}>
              С возвращением, {data?.user?.name || 'Студент'}!
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-2)', margin: 0 }}>
              Группа: <strong style={{ color: 'var(--text-1)' }}>{data?.user?.group?.name || 'Ilmhona C++ 2026'}</strong>
            </p>
          </div>

          {/* Next Lesson Action Card */}
          {data?.nextLesson && (
            <div style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '16px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              minWidth: 260,
            }}>
              <div>
                <span style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', display: 'block' }}>
                  Текущая тема
                </span>
                <p style={{ fontSize: 13.5, fontWeight: 700, margin: '2px 0 0', color: 'var(--text-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 240 }}>
                  {data.nextLesson.title}
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-3)', margin: 0 }}>
                  {data.nextLesson.moduleTitle}
                </p>
              </div>

              <Link
                href={`/student/lesson/${data.nextLesson.id}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: 'var(--accent)',
                  color: '#ffffff',
                  boxShadow: '0 2px 10px rgba(0,168,232,0.25)',
                }}
              >
                <Play style={{ width: 13, height: 13 }} />
                Продолжить обучение
              </Link>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}>
          <div style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'var(--accent-dim)',
              border: '1px solid rgba(0,168,232,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--accent)',
            }}>
              <TrendingUp style={{ width: 22, height: 22 }} />
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, display: 'block' }}>
                Общий прогресс
              </span>
              <span style={{ fontSize: 24, fontWeight: 900, color: 'var(--text-1)', fontFamily: 'var(--font-mono)' }}>
                {data?.overallPercent || 0}%
              </span>
            </div>
          </div>

          <div style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(34,197,94,0.12)',
              border: '1px solid rgba(34,197,94,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--success)',
            }}>
              <CheckCircle2 style={{ width: 22, height: 22 }} />
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, display: 'block' }}>
                Пройдено тем
              </span>
              <span style={{ fontSize: 24, fontWeight: 900, color: 'var(--text-1)', fontFamily: 'var(--font-mono)' }}>
                {data?.completedLessons || 0} / {data?.totalLessons || 24}
              </span>
            </div>
          </div>

          <div style={{
            background: 'var(--surface-1)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(168,85,247,0.12)',
              border: '1px solid rgba(168,85,247,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a855f7',
            }}>
              <Award style={{ width: 22, height: 22 }} />
            </div>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 600, display: 'block' }}>
                Решено задач C++
              </span>
              <span style={{ fontSize: 24, fontWeight: 900, color: 'var(--text-1)', fontFamily: 'var(--font-mono)' }}>
                {data?.solvedTasks || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Weekly Progress Breakdown */}
        <div style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: 'var(--text-1)' }}>
              Прогресс по неделям обучения
            </h2>
            <Link
              href="/student/course"
              style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              Все темы <ArrowRight style={{ width: 14, height: 14 }} />
            </Link>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: 12,
          }}>
            {data?.weeklyProgress?.map((w) => (
              <div
                key={w.weekNumber}
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 10,
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 4,
                    background: w.percent === 100 ? 'rgba(34,197,94,0.15)' : 'var(--accent-dim)',
                    color: w.percent === 100 ? 'var(--success)' : 'var(--accent)',
                  }}>
                    Неделя {w.weekNumber}
                  </span>
                  <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-2)' }}>
                    {w.percent}%
                  </span>
                </div>
                <p style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-1)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {w.title}
                </p>
                <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      background: w.percent === 100 ? 'var(--success)' : 'var(--accent)',
                      borderRadius: 2,
                      width: `${w.percent}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
