'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
  Play,
  CheckSquare,
  Sparkles,
} from 'lucide-react';

interface Step {
  id: string;
  stepType: string;
  title: string;
  maxScore: number;
}

interface Lesson {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  stepsCount: number;
  totalSteps?: number;
  completedSteps?: number;
  status?: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
  steps: Step[];
  isCompleted: boolean;
  percent: number;
}

interface Module {
  id: string;
  weekNumber: number;
  title: string;
  description: string;
  lessons: Lesson[];
}

export default function CourseTreePage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [courseInfo, setCourseInfo] = useState<any>(null);
  const [expandedWeeks, setExpandedWeeks] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: false,
    4: false,
    5: false,
    6: false,
    7: false,
    8: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/course')
      .then((res) => res.json())
      .then((data) => {
        if (data.course) {
          setCourseInfo(data.course);
          setModules(data.course.modules);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const toggleWeek = (weekNum: number) => {
    setExpandedWeeks((prev) => ({
      ...prev,
      [weekNum]: !prev[weekNum],
    }));
  };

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
        
        {/* Course Header Banner */}
        <div style={{
          background: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 640 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--text-1)' }}>ilm</span>
                <span style={{ fontSize: 13, fontWeight: 900, color: 'var(--accent)' }}>hona</span>
                <span style={{ color: 'var(--border)' }}>|</span>
                <span style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 9px',
                  borderRadius: 9999,
                  background: 'var(--accent-dim)',
                  color: 'var(--accent)',
                  border: '1px solid rgba(0,168,232,0.25)',
                }}>
                  8 недель · 24 темы · 384 интерактивных этапа
                </span>
              </div>
              <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0, color: 'var(--text-1)', letterSpacing: '-0.02em' }}>
                {courseInfo?.title || 'C++ для начинающих'}
              </h1>
              <p style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.5, margin: 0 }}>
                {courseInfo?.description}
              </p>
            </div>

            <div style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '16px 22px',
              textAlign: 'center',
              minWidth: 160,
            }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', display: 'block', marginBottom: 2 }}>
                Прогресс курса
              </span>
              <span style={{ fontSize: 32, fontWeight: 900, color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                {courseInfo?.totalPercent || 0}%
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-2)', display: 'block', marginTop: 2 }}>
                {courseInfo?.completedLessons || 0} из {courseInfo?.totalLessons || 24} тем
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, var(--accent) 0%, var(--success) 100%)',
                borderRadius: 3,
                width: `${courseInfo?.totalPercent || 0}%`,
                transition: 'width 0.5s ease',
              }}
            />
          </div>
        </div>

        {/* Modules List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {modules.map((mod) => {
            const isExpanded = !!expandedWeeks[mod.weekNumber];
            const completedCount = mod.lessons.filter((l) => l.isCompleted).length;
            const weekPercent =
              mod.lessons.length > 0
                ? Math.round((completedCount / mod.lessons.length) * 100)
                : 0;

            return (
              <div
                key={mod.id}
                style={{
                  background: 'var(--surface-1)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  overflow: 'hidden',
                  transition: 'border-color 0.15s',
                }}
              >
                {/* Module Header Button */}
                <button
                  type="button"
                  onClick={() => toggleWeek(mod.weekNumber)}
                  style={{
                    width: '100%',
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 800,
                      background: weekPercent === 100 ? 'rgba(34,197,94,0.15)' : 'var(--accent-dim)',
                      color: weekPercent === 100 ? 'var(--success)' : 'var(--accent)',
                      border: weekPercent === 100 ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(0,168,232,0.25)',
                      flexShrink: 0,
                    }}>
                      Н{mod.weekNumber}
                    </div>
                    <div>
                      <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-1)' }}>
                        {mod.title}
                      </h2>
                      <p style={{ fontSize: 12, color: 'var(--text-2)', margin: '2px 0 0' }}>
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
                    <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-1)' }}>
                        {completedCount} из {mod.lessons.length} тем
                      </span>
                      <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
                        {weekPercent}%
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronDown style={{ width: 18, height: 18, color: 'var(--accent)' }} />
                    ) : (
                      <ChevronRight style={{ width: 18, height: 18, color: 'var(--text-3)' }} />
                    )}
                  </div>
                </button>

                {/* Lessons inside module */}
                {isExpanded && (
                  <div style={{
                    borderTop: '1px solid var(--border)',
                    background: 'var(--surface-0)',
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}>
                    {mod.lessons.map((les) => {
                      const totalSteps = les.totalSteps || les.stepsCount || (les.steps?.length) || 16;
                      const compSteps = les.completedSteps ?? (les.isCompleted ? totalSteps : Math.round(((les.percent || 0) / 100) * totalSteps));
                      const isDone = les.isCompleted || les.percent >= 100;
                      const inProgress = !isDone && (compSteps > 0 || les.percent > 0);

                      return (
                        <div
                          key={les.id}
                          style={{
                            background: 'var(--surface-2)',
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: '14px 18px',
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 14,
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1, minWidth: 240 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              {isDone ? (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5,
                                  background: 'rgba(34,197,94,0.12)', color: 'var(--success)', border: '1px solid rgba(34,197,94,0.25)',
                                }}>
                                  <CheckCircle2 style={{ width: 13, height: 13 }} /> Завершено
                                </span>
                              ) : inProgress ? (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center', gap: 4,
                                  fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 5,
                                  background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid rgba(0,168,232,0.25)',
                                }}>
                                  В процессе
                                </span>
                              ) : (
                                <span style={{
                                  display: 'inline-flex', alignItems: 'center',
                                  fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 5,
                                  background: 'var(--surface-raised)', color: 'var(--text-3)', border: '1px solid var(--border)',
                                }}>
                                  Не начат
                                </span>
                              )}

                              <span style={{ fontSize: 11, color: 'var(--text-3)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <Clock style={{ width: 12, height: 12 }} /> {les.estimatedMinutes || 45} мин
                              </span>
                            </div>

                            <h3 style={{ fontSize: 14.5, fontWeight: 700, margin: 0, color: 'var(--text-1)' }}>
                              {les.title}
                            </h3>

                            {les.description && (
                              <p style={{ fontSize: 12, color: 'var(--text-2)', margin: 0, lineHeight: 1.4 }}>
                                {les.description}
                              </p>
                            )}

                            {/* Steps Mini Progress Bar */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                              <div style={{ flex: 1, maxWidth: 200, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                                <div
                                  style={{
                                    height: '100%',
                                    background: isDone ? 'var(--success)' : 'var(--accent)',
                                    borderRadius: 2,
                                    width: `${Math.round((compSteps / totalSteps) * 100)}%`,
                                  }}
                                />
                              </div>
                              <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
                                {compSteps}/{totalSteps} шагов
                              </span>
                            </div>
                          </div>

                          {/* CTA button */}
                          <Link
                            href={`/student/lesson/${les.id}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '8px 16px',
                              borderRadius: 8,
                              fontSize: 12.5,
                              fontWeight: 700,
                              textDecoration: 'none',
                              background: isDone ? 'var(--surface-raised)' : 'var(--accent)',
                              color: isDone ? 'var(--text-1)' : '#ffffff',
                              border: isDone ? '1px solid var(--border)' : 'none',
                              boxShadow: isDone ? 'none' : '0 2px 10px rgba(0,168,232,0.25)',
                              flexShrink: 0,
                            }}
                          >
                            <Play style={{ width: 13, height: 13 }} />
                            {isDone ? 'Повторить' : inProgress ? 'Продолжить' : 'Начать'}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
