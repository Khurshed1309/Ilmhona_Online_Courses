'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronRight, ChevronDown, Check, ArrowLeft, ArrowRight,
  Maximize2, Minimize2, PanelLeftClose, PanelLeftOpen, Sun, Moon,
  Columns2, FileText, Code2,
} from 'lucide-react';
import StepStepper, { StepTypeIcon, stepTypeLabel } from '@/components/StepStepper';
import CodeEditor from '@/components/CodeEditor';
import QuizStep from '@/components/QuizStep';
import MarkdownView from '@/components/MarkdownView';
import { useTheme } from '@/components/ThemeProvider';
import s from './lesson.module.css';

type WorkspaceMode = 'split' | 'task-only' | 'editor-only';

const workspaceModes: { id: WorkspaceMode; label: string; icon: typeof Columns2 }[] = [
  { id: 'split', label: 'Сплит', icon: Columns2 },
  { id: 'task-only', label: 'Условие', icon: FileText },
  { id: 'editor-only', label: 'Код', icon: Code2 },
];

const NARROW_QUERY = '(max-width: 900px)';

// Эмодзи в начале названия шага заменяется иконкой типа рядом с заголовком
const stripLeadingEmoji = (title: string) => (title || '').replace(/^\p{Extended_Pictographic}️?\s*/u, '');

// В условиях задач первая строка — «> **Сложность:** 🟡 Средний уровень».
// Вынимаем её из текста и показываем компактным бейджем рядом с заголовком.
const DIFFICULTY_RE = /^>\s*\*\*Сложность:\*\*\s*(.+)\n?/m;

function splitDifficulty(content: string) {
  const m = (content || '').match(DIFFICULTY_RE);
  if (!m) return { difficulty: null, body: content };
  const text = m[1];
  const difficulty = /Лёгк|Легк/i.test(text)
    ? { tone: 'easy', label: 'Лёгкий' }
    : /Повыш|Сложн/i.test(text)
      ? { tone: 'hard', label: 'Повышенный' }
      : { tone: 'medium', label: 'Средний' };
  return { difficulty, body: content.replace(m[0], '').replace(/^\s+/, '') };
}

const hasExamplesTable = (content: string) => /^\|.*Входные данные/m.test(content || '');

export default function LessonPlayerPage() {
  const params = useParams();
  const router = useRouter();
  const lessonId = params.id as string;
  const { theme, toggleTheme } = useTheme();

  const [lesson, setLesson] = useState<any>(null);
  const [sidebarData, setSidebarData] = useState<any>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isNarrow, setIsNarrow] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('split');
  const [splitPercent, setSplitPercent] = useState(45);
  const [samplesExpanded, setSamplesExpanded] = useState(true);
  const [xpToast, setXpToast] = useState<number | null>(null);

  const isDraggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { fetchLesson(); }, [lessonId]);

  // На узких экранах панели идут друг под другом с переключателем «Условие / Код»,
  // а содержание курса по умолчанию свёрнуто, чтобы не съедать ширину
  useEffect(() => {
    const mq = window.matchMedia(NARROW_QUERY);
    const sync = () => setIsNarrow(mq.matches);
    sync();
    setSidebarOpen(window.innerWidth >= 1200);
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const fetchLesson = async () => {
    try {
      const res = await fetch(`/api/course/lesson/${lessonId}`);
      const data = await res.json();
      if (data.lesson) {
        setLesson(data.lesson);
        setSidebarData(data.sidebar);
        if (data.lesson.module?.id) {
          setExpandedModules(prev => ({ ...prev, [data.lesson.module.id]: true }));
        }
        const firstIncomplete = data.lesson.steps.findIndex((st: any) => !st.isCompleted);
        setCurrentStepIndex(firstIncomplete !== -1 ? firstIncomplete : 0);
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDraggingRef.current = true;
    const onMouseMove = (ev: MouseEvent) => {
      if (!isDraggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = Math.min(70, Math.max(25, ((ev.clientX - rect.left) / rect.width) * 100));
      setSplitPercent(pct);
    };
    const onMouseUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  const handleCompleteStep = async (stepId: string, score = 10) => {
    try {
      const res = await fetch('/api/student/step-complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stepId, score }),
      });
      const data = await res.json();
      if (!lesson?.steps[currentStepIndex]?.isCompleted) {
        setXpToast(score);
        setTimeout(() => setXpToast(null), 1800);
      }
      setLesson((prev: any) => {
        if (!prev) return prev;
        const steps = [...prev.steps];
        if (steps[currentStepIndex]) steps[currentStepIndex] = { ...steps[currentStepIndex], isCompleted: true, score };
        return { ...prev, steps, completedSteps: data.completedSteps || (prev.completedSteps + 1) };
      });
    } catch (e) { console.error(e); }
  };

  const goToStep = (idx: number) => {
    setCurrentStepIndex(idx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNextStep = async () => {
    if (!lesson) return;
    const cur = lesson.steps[currentStepIndex];
    if (cur && (cur.stepType === 'THEORY' || cur.stepType === 'SUMMARY') && !cur.isCompleted) {
      await handleCompleteStep(cur.id, 10);
    }
    if (currentStepIndex < lesson.steps.length - 1) {
      goToStep(currentStepIndex + 1);
    } else if (lesson?.nextLesson) {
      router.push(`/student/lesson/${lesson.nextLesson.id}`);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      goToStep(currentStepIndex - 1);
    } else if (lesson?.prevLesson) {
      router.push(`/student/lesson/${lesson.prevLesson.id}`);
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  if (loading) {
    return <div className="loading-screen" style={{ minHeight: '100vh' }}><div className="spinner" /></div>;
  }

  if (!lesson) {
    return (
      <div className="empty" style={{ minHeight: '80vh', display: 'grid', placeContent: 'center', gap: 12 }}>
        <h2 className="h2" style={{ color: 'var(--text)' }}>Урок не найден</h2>
        <Link href="/student/course" className="card-link">← К списку уроков</Link>
      </div>
    );
  }

  const currentStep = lesson.steps[currentStepIndex];
  const isLastStep = currentStepIndex === lesson.steps.length - 1;
  const lessonDone = lesson.steps.filter((st: any) => st.isCompleted).length;
  const isCode = currentStep?.stepType === 'CODE_PRACTICE';

  // На узком экране «Сплит» недоступен: показываем одну панель
  const mode: WorkspaceMode = isNarrow && workspaceMode === 'split' ? 'task-only' : workspaceMode;
  const modes = isNarrow ? workspaceModes.filter((m) => m.id !== 'split') : workspaceModes;

  let parsedTestCases: any[] = [];
  if (isCode && currentStep?.testCases) {
    try {
      const p = JSON.parse(currentStep.testCases);
      parsedTestCases = Array.isArray(p) ? p : [];
    } catch { parsedTestCases = []; }
  }
  const sampleCases = parsedTestCases.filter((t) => !t.isHidden);
  const { difficulty, body: taskBody } = splitDifficulty(currentStep?.content || '');

  const stepHeading = (
    <>
      <span className={s.kind}>
        <StepTypeIcon step={currentStep} size={15} />
        {stepTypeLabel(currentStep.stepType, currentStep.title)}
      </span>
      <h2 className={s.stepTitle}>{stripLeadingEmoji(currentStep.title)}</h2>
    </>
  );

  return (
    <div className={s.player}>
      {xpToast !== null && <div className={`${s.xpToast} animate-pop`} role="status">+{xpToast} XP</div>}

      {/* ── Шапка ── */}
      <header className={s.header}>
        <div className={s.headLeft}>
          <Link href="/student/dashboard" className={s.logo} aria-label="Ilmhona — на главную кабинета">ilm<span>hona</span></Link>
          <button
            onClick={() => setSidebarOpen(o => !o)}
            className="icon-btn"
            title="Содержание курса"
            aria-label={sidebarOpen ? 'Скрыть содержание курса' : 'Показать содержание курса'}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
          </button>
          <Link href="/student/course" className={s.back} aria-label="К списку уроков">
            <ArrowLeft size={16} /> <span>Уроки</span>
          </Link>
          <h1 className={s.lessonTitle}>{lesson.title}</h1>
        </div>

        <div className={s.headRight}>
          {isCode && (
            <div className="segmented" role="group" aria-label="Режим рабочей области">
              {modes.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  className={mode === id ? 'active' : ''}
                  onClick={() => setWorkspaceMode(id)}
                  aria-pressed={mode === id}
                  aria-label={label}
                >
                  <Icon /><span className={s.modeLabel}>{label}</span>
                </button>
              ))}
            </div>
          )}
          <button onClick={toggleTheme} className="icon-btn" title="Переключить тему" aria-label={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </button>
          <button onClick={toggleFullscreen} className={`icon-btn ${s.hideNarrow}`} title="На весь экран" aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}>
            {isFullscreen ? <Minimize2 /> : <Maximize2 />}
          </button>
        </div>
      </header>

      <div className={s.body}>
        {/* ── Содержание курса ── */}
        {sidebarOpen && (
          <aside className={s.sidebar} aria-label="Содержание курса">
            <div className={s.sideHead}>
              <span className={s.sideLabel}>C++ для начинающих</span>
              <span className={s.sideCount}>
                <b className="num">{sidebarData?.completedLessons || 0}</b> из {sidebarData?.totalLessons || 24} уроков
              </span>
            </div>

            <nav className={s.outline}>
              {sidebarData?.modules?.map((mod: any) => {
                const isExpanded = expandedModules[mod.id] ?? false;
                return (
                  <div key={mod.id} className={s.module}>
                    <button
                      onClick={() => setExpandedModules(p => ({ ...p, [mod.id]: !p[mod.id] }))}
                      className={s.moduleHead}
                      aria-expanded={isExpanded}
                    >
                      <span>
                        <small>Неделя {mod.weekNumber}</small>
                        {mod.title}
                      </span>
                      {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>

                    {isExpanded && mod.lessons?.map((les: any) => {
                      const isCurrent = les.id === lessonId;
                      return (
                        <Link
                          key={les.id}
                          href={`/student/lesson/${les.id}`}
                          className={`${s.outlineLesson} ${isCurrent ? s.outlineCurrent : ''}`}
                          title={les.title}
                          aria-current={isCurrent ? 'page' : undefined}
                        >
                          <span className={`${s.outlineMark} ${les.isCompleted ? s.outlineDone : ''}`}>
                            {les.isCompleted && <Check size={11} strokeWidth={3.5} />}
                          </span>
                          <span className={s.outlineText}>
                            <span className={s.outlineTitle}>{les.title}</span>
                            {isCurrent && (
                              <span
                                className="progress progress-thin progress-success"
                                role="progressbar"
                                aria-label="Прогресс урока"
                                aria-valuenow={lessonDone}
                                aria-valuemax={lesson.steps.length}
                              >
                                <span style={{ width: `${lesson.steps.length ? (lessonDone / lesson.steps.length) * 100 : 0}%` }} />
                              </span>
                            )}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </nav>
          </aside>
        )}

        {/* ── Рабочая область ── */}
        <main className={s.main}>
          <div className={s.stepper}>
            <StepStepper steps={lesson.steps} currentStepIndex={currentStepIndex} onSelectStep={goToStep} />
          </div>

          <div ref={containerRef} className={s.content}>
            {/* Теория / итоги */}
            {(currentStep?.stepType === 'THEORY' || currentStep?.stepType === 'SUMMARY') && (
              <div className={`${s.panel} ${s.scroll}`}>
                <article className={s.reading}>
                  {stepHeading}
                  <MarkdownView content={currentStep.content} />
                  {currentStep.isCompleted ? (
                    <p className={s.doneNote}><Check size={16} /> Шаг пройден</p>
                  ) : (
                    <button onClick={() => handleCompleteStep(currentStep.id, 10)} className={`btn btn-ghost btn-sm ${s.markRead}`}>
                      <Check /> Отметить изученным
                    </button>
                  )}
                </article>
              </div>
            )}

            {/* Задача с кодом */}
            {isCode && (
              <div className={s.workspace}>
                {mode !== 'editor-only' && (
                  <div
                    className={`${s.panel} ${s.task}`}
                    style={{ width: mode === 'task-only' ? '100%' : `${splitPercent}%` }}
                  >
                    {stepHeading}
                    {difficulty && (
                      <span className={`${s.difficulty} ${s[difficulty.tone]}`}>
                        <i aria-hidden /> {difficulty.label} · {currentStep.maxScore || 10} баллов
                      </span>
                    )}

                    <MarkdownView content={taskBody} className={s.taskText} />

                    {/* Примеры из тестов — только если в условии нет своей таблицы примеров */}
                    {sampleCases.length > 0 && !hasExamplesTable(taskBody) && (
                      <div className={s.samples}>
                        <button onClick={() => setSamplesExpanded(e => !e)} className={s.samplesHead} aria-expanded={samplesExpanded}>
                          <span>Примеры ({sampleCases.length})</span>
                          {samplesExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </button>
                        {samplesExpanded && sampleCases.map((tc: any, i: number) => (
                          <div key={i} className={s.sample}>
                            <div><span>Ввод</span><pre>{tc.input || '(пусто)'}</pre></div>
                            <div><span>Вывод</span><pre>{tc.expectedOutput}</pre></div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {mode === 'split' && (
                  <div
                    className="resizer-handle"
                    onMouseDown={handleMouseDown}
                    onDoubleClick={() => setSplitPercent(50)}
                    role="separator"
                    aria-orientation="vertical"
                    aria-label="Изменить ширину панелей"
                    title="Потяните, чтобы изменить ширину. Двойной клик — поровну"
                  />
                )}

                {mode !== 'task-only' && (
                  <div className={s.editor} style={{ width: mode === 'editor-only' ? '100%' : `${100 - splitPercent}%` }}>
                    <CodeEditor
                      key={currentStep.id}
                      stepId={currentStep.id}
                      initialCode={currentStep.userCode || currentStep.starterCode}
                      starterCode={currentStep.starterCode}
                      testCases={parsedTestCases}
                      onSubmissionSuccess={score => handleCompleteStep(currentStep.id, score)}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Тест */}
            {currentStep?.stepType === 'QUIZ' && (
              <div className={`${s.panel} ${s.scroll}`}>
                <div className={s.reading}>
                  <QuizStep
                    key={currentStep.id}
                    quizDataJson={currentStep.quizData}
                    isCompleted={currentStep.isCompleted}
                    onComplete={score => handleCompleteStep(currentStep.id, score)}
                    onNextStep={handleNextStep}
                  />
                </div>
              </div>
            )}
          </div>

          <footer className={s.footer}>
            <button onClick={handlePrevStep} className="btn btn-ghost" disabled={currentStepIndex === 0 && !lesson.prevLesson}>
              <ArrowLeft /> Назад
            </button>
            <button onClick={handleNextStep} className="btn btn-primary">
              {isLastStep ? (lesson.nextLesson ? 'Следующий урок' : 'Завершить урок') : 'Дальше'} <ArrowRight />
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
