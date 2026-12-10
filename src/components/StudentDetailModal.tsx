'use client';

import StudyMetrics from '@/components/StudyMetrics';
import { studyPercent, type StudyCounts } from '@/lib/study-metrics';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ModalDialog from '@/components/ModalDialog';
import { Check, ChevronDown, Copy, X } from 'lucide-react';
import { formatDateTime, initials } from '@/lib/format';
import { submissionStatus } from '@/lib/status';
import s from './StudentDetailModal.module.css';

interface ViewingCode {
  stepTitle: string;
  submissionId?: string;
  code: string;
  status: string;
  executionTimeMs?: number;
  submittedAt?: string;
}

const STEP_KIND: Record<string, string> = {
  THEORY: 'Теория',
  CODE_PRACTICE: 'Задача',
  QUIZ: 'Тест',
  SUMMARY: 'Итоги',
};

// Профиль студента для преподавателя: прогресс по урокам, шаги и отправленный код
export default function StudentDetailModal({
  studentId,
  initialLessonId,
  onClose,
}: {
  studentId: string;
  initialLessonId?: string;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);
  const [viewingCode, setViewingCode] = useState<ViewingCode | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setDetail(null);
    fetch(`/api/teacher/students/${studentId}`, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (!data.student || controller.signal.aborted) return;
        setDetail(data);
        if (initialLessonId) {
          setExpandedLessonId(initialLessonId);
        } else {
          const all = data.modules?.flatMap((m: any) => m.lessons) || [];
          const active = all.find((l: any) => l.status === 'IN_PROGRESS') || all[0];
          if (active) setExpandedLessonId(active.id);
        }
      })
      .catch(() => { if (!controller.signal.aborted) setDetail(null); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [studentId, initialLessonId, attempt]);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const st = detail?.student;

  return (
    <>
      <ModalDialog label="Профиль студента" maxWidth={940} onClose={onClose}>
          <div className="modal-head">
            <div className={s.person}>
              <span className="avatar avatar-lg" aria-hidden="true">
                {st ? initials(st.name) : ''}
              </span>
              <div>
                <h2 className="h2">{st?.name || 'Загрузка…'}</h2>
                {st && <span className="subtle mono" style={{ fontSize: 13.5 }}>{st.login ?? ''}</span>}
              </div>
            </div>
            <button className="icon-btn" data-close-dialog title="Закрыть"><X /></button>
          </div>

          <div className="modal-body">
            {loading ? (
              <PageSkeleton label="Загрузка профиля" variant="list" />
            ) : !detail ? (
              <LoadError message="Не удалось загрузить данные студента." onRetry={() => setAttempt(value => value + 1)} />
            ) : (
              <>
                <div className={s.stats}>
                  <div>
                    <span className="stat-label">Прогресс</span>
                    <span className="stat-value">{st.study ? studyPercent(st.study.completedAll, st.study.allSteps) : st.overallPercent}<small>%</small></span>
                  </div>
                  <div>
                    <span className="stat-label">Уроков пройдено</span>
                    <span className="stat-value">{st.completedLessonsCount}<small> / {st.totalLessonsCount}</small></span>
                  </div>
                  <div>
                    <span className="stat-label">Шагов пройдено</span>
                    <span className="stat-value">{st.study?.completedAll ?? st.totalStepsDone}</span>
                  </div>
                  <div>
                    <span className="stat-label">Задач решено</span>
                    <span className="stat-value">{st.totalSolvedTasksCount}</span>
                  </div>
                </div>

                {!detail.modules?.length && <div className="empty">Ученик ещё не начал ни одного курса.</div>}
                {detail.modules?.map((mod: any) => (
                  <section key={mod.id} className={s.module}>
                    <h3 className={s.moduleTitle}>{mod.courseTitle} · {mod.title}</h3>
                    <div className={s.lessons}>
                      {mod.lessons.map((les: any) => {
                        const open = expandedLessonId === les.id;
                        return (
                          <div key={les.id} className={s.lesson}>
                            <button className={s.lessonRow} aria-expanded={open} onClick={() => setExpandedLessonId(open ? null : les.id)}>
                              <span className={s.lessonMain}>
                                <b>{les.title}</b>
                                <span className="subtle">
                                  <StudyMetrics study={les.study} />
                                  {les.stoppedAtStep && les.status === 'IN_PROGRESS' && <> · остановился на «{les.stoppedAtStep}»</>}
                                </span>
                              </span>
                              <span className={s.dots}>
                                {les.steps.map((step: any) => (
                                  <i
                                    key={step.id}
                                    className={step.isCompleted ? s.dotDone : les.status === 'IN_PROGRESS' && step.title === les.stoppedAtStep ? s.dotStop : undefined}
                                  />
                                ))}
                              </span>
                              {les.status === 'COMPLETED' ? (
                                <span className="tag tag-success">Пройден</span>
                              ) : les.status === 'IN_PROGRESS' ? (
                                <span className="tag tag-warning">{les.percent}%</span>
                              ) : les.status === 'UNAVAILABLE' ? (
                                <span className="tag">Без зачёта</span>
                              ) : (
                                <span className="tag">Не начат</span>
                              )}
                              <ChevronDown size={16} className={open ? s.chevOpen : s.chev} />
                            </button>

                            {open && (
                              <ol className={s.steps}>
                                {les.steps.map((step: any) => {
                                  const code = step.lastCode || step.latestSubmission?.code;
                                  const stopped = les.status === 'IN_PROGRESS' && !step.isCompleted && step.title === les.stoppedAtStep;
                                  return (
                                    <li key={step.id} className={stopped ? s.stepStopped : undefined}>
                                      <span className={`${s.stepMark} ${step.isCompleted ? s.stepDone : ''}`}>
                                        {step.isCompleted ? <Check size={12} strokeWidth={3.5} /> : step.orderIndex}
                                      </span>
                                      <span className={s.stepText}>
                                        <small>{STEP_KIND[step.stepType] || 'Шаг'}{step.progressEligible === false && ' · без зачёта'}{stopped && ' · остановился здесь'}</small>
                                        {step.title}
                                      </span>
                                      {step.stepType === 'CODE_PRACTICE' && code && (
                                        <button
                                          className="btn btn-secondary btn-sm"
                                          onClick={() =>
                                            setViewingCode({
                                              stepTitle: step.title,
                                              submissionId: step.latestSubmission?.id,
                                              code,
                                              status: step.latestSubmission?.status || (step.isCompleted ? 'ACCEPTED' : 'SAVED'),
                                              executionTimeMs: step.latestSubmission?.executionTimeMs,
                                              submittedAt: step.completedAt || step.latestSubmission?.createdAt,
                                            })
                                          }
                                        >
                                          Код
                                        </button>
                                      )}
                                    </li>
                                  );
                                })}
                              </ol>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </>
            )}
          </div>
      </ModalDialog>

      {viewingCode && (
        <ModalDialog label="Код студента" maxWidth={760} onClose={() => setViewingCode(null)}>
            <div className="modal-head">
              <div>
                <h3 className="h3">{viewingCode.stepTitle}</h3>
                <div className={s.codeMeta}>
                  <span className={`tag ${submissionStatus(viewingCode.status).tag}`}>{submissionStatus(viewingCode.status).label}</span>
                  {viewingCode.executionTimeMs !== undefined && <span className="num">{viewingCode.executionTimeMs} мс</span>}
                  {viewingCode.submittedAt && <span>{formatDateTime(viewingCode.submittedAt)}</span>}
                  <span>· {st?.name}</span>
                </div>
              </div>
              <div className="row gap-8">
                <button className="btn btn-secondary btn-sm" onClick={() => copyCode(viewingCode.code)}>
                  {copied ? <Check /> : <Copy />} {copied ? 'Скопировано' : 'Копировать'}
                </button>
                <button className="icon-btn" data-close-dialog title="Закрыть"><X /></button>
              </div>
            </div>
            <pre className={s.code} tabIndex={0}><code>{viewingCode.code}</code></pre>
            {viewingCode.submissionId && <div className={s.reviewLink}>
              <Link className="btn btn-secondary btn-sm" href={`/teacher/review/${viewingCode.submissionId}`}>Открыть отправку</Link>
            </div>}
        </ModalDialog>
      )}
    </>
  );
}
