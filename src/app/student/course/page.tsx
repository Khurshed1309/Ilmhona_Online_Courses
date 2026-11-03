'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Clock, Sparkles, Zap } from 'lucide-react';
import s from './course.module.css';

interface Lesson {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  totalSteps: number;
  completedSteps: number;
  isCompleted: boolean;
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
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/course')
      .then((res) => res.json())
      .then((data) => {
        if (!data.course) return;
        const mods: Module[] = data.course.modules;
        setCourseInfo(data.course);
        setModules(mods);

        // Раскрываем неделю с текущим уроком и неделю из ссылки #week-N
        const current = mods.find((m) => m.lessons.some((l) => !l.isCompleted));
        const fromHash = Number(window.location.hash.replace('#week-', '')) || 0;
        setExpanded({ [current?.weekNumber ?? 1]: true, ...(fromHash ? { [fromHash]: true } : {}) });
        if (fromHash) {
          setTimeout(() => document.getElementById(`week-${fromHash}`)?.scrollIntoView({ behavior: 'smooth' }), 50);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading-screen"><div className="spinner" /></div>;
  }

  const nextLessonId = modules.flatMap((m) => m.lessons).find((l) => !l.isCompleted)?.id;
  const total = courseInfo?.totalLessons || 24;
  const done = courseInfo?.completedLessons || 0;

  return (
    <div className="page" style={{ maxWidth: 880 }}>
      <div className="page-head">
        <div>
          <span className="eyebrow"><Sparkles size={14} /> 8 недель · 24 темы · 384 интерактивных этапа</span>
          <h1 className="h1">{courseInfo?.title || 'C++ для начинающих'}</h1>
        </div>
        <div className={s.total}>
          <span className="muted"><b className="num">{done}</b> из {total} уроков</span>
          <span className="progress progress-success"><span style={{ width: `${Math.round((done / total) * 100)}%` }} /></span>
        </div>
      </div>

      <ol className={s.weeks}>
        {modules.map((mod) => {
          const doneCount = mod.lessons.filter((l) => l.isCompleted).length;
          const complete = doneCount === mod.lessons.length && mod.lessons.length > 0;
          const isCurrent = mod.lessons.some((l) => l.id === nextLessonId);
          const isOpen = !!expanded[mod.weekNumber];

          return (
            <li key={mod.id} id={`week-${mod.weekNumber}`} className={s.week}>
              <span className={`${s.node} ${complete ? s.nodeDone : isCurrent ? s.nodeCurrent : ''}`}>
                {complete ? <Check size={22} strokeWidth={3} /> : mod.weekNumber}
              </span>

              <div className={s.weekBody}>
                <button
                  type="button"
                  className={s.weekHead}
                  onClick={() => setExpanded((p) => ({ ...p, [mod.weekNumber]: !p[mod.weekNumber] }))}
                  aria-expanded={isOpen}
                >
                  <span>
                    <span className={s.weekNum}>Неделя {mod.weekNumber}{isCurrent && ' · сейчас'}</span>
                    <span className={s.weekTitle}>{mod.title}</span>
                  </span>
                  <span className={s.weekMeta}>
                    {doneCount} из {mod.lessons.length}
                    <ChevronDown size={18} className={isOpen ? s.chevOpen : s.chev} />
                  </span>
                </button>

                {isOpen && (
                  <div className={s.lessons}>
                    {mod.lessons.map((les) => {
                      const totalSteps = les.totalSteps || 16;
                      const steps = les.completedSteps || 0;
                      const inProgress = !les.isCompleted && steps > 0;
                      const isNext = les.id === nextLessonId;

                      return (
                        <div key={les.id} className={`${s.lesson} ${isNext ? s.lessonNext : ''}`}>
                          <div className={s.lessonMain}>
                            <Link href={`/student/lesson/${les.id}`} className={s.lessonTitle}>{les.title}</Link>
                            {les.description && <p className={s.lessonDesc}>{les.description}</p>}
                            <div className={s.lessonMeta}>
                              {les.isCompleted ? (
                                <span className="tag tag-success"><Check /> Пройден</span>
                              ) : inProgress ? (
                                <span className="tag tag-brand">{steps} из {totalSteps} шагов</span>
                              ) : (
                                <span className="subtle">{totalSteps} шагов</span>
                              )}
                              <span className={s.minutes}><Clock size={14} /> {les.estimatedMinutes || 45} мин</span>
                              {!les.isCompleted && (
                                <span className="tag tag-sun"><Zap /> +{(totalSteps - steps) * 10} XP</span>
                              )}
                            </div>
                          </div>
                          <Link
                            href={`/student/lesson/${les.id}`}
                            className={`btn btn-sm ${isNext ? 'btn-primary' : 'btn-secondary'}`}
                          >
                            {les.isCompleted ? 'Повторить' : inProgress ? 'Продолжить' : 'Начать'}
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
