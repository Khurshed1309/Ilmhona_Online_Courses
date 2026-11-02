'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronRight, ChevronDown, Check, CheckCircle2,
  ArrowLeft, ArrowRight, Maximize2, Minimize2,
  PanelLeftClose, PanelLeftOpen, Sun, Moon,
  Columns, FileText, Code2,
} from 'lucide-react';
import StepStepper from '@/components/StepStepper';
import CodeEditor from '@/components/CodeEditor';
import QuizStep from '@/components/QuizStep';
import MarkdownView from '@/components/MarkdownView';
import { useTheme } from '@/components/ThemeProvider';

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
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [workspaceMode, setWorkspaceMode] = useState<'split' | 'task-only' | 'editor-only'>('split');
  const [splitPercent, setSplitPercent] = useState(45);
  const [samplesExpanded, setSamplesExpanded] = useState(true);

  const isDraggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => { fetchLesson(); }, [lessonId]);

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
        const firstIncomplete = data.lesson.steps.findIndex((s: any) => !s.isCompleted);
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
      setLesson((prev: any) => {
        if (!prev) return prev;
        const steps = [...prev.steps];
        if (steps[currentStepIndex]) steps[currentStepIndex] = { ...steps[currentStepIndex], isCompleted: true, score };
        return { ...prev, steps, completedSteps: data.completedSteps || (prev.completedSteps + 1) };
      });
    } catch (e) { console.error(e); }
  };

  const handleNextStep = async () => {
    if (!lesson) return;
    const cur = lesson.steps[currentStepIndex];
    if (cur && (cur.stepType === 'THEORY' || cur.stepType === 'SUMMARY') && !cur.isCompleted) {
      await handleCompleteStep(cur.id, 10);
    }
    if (currentStepIndex < lesson.steps.length - 1) {
      setCurrentStepIndex(i => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (lesson?.nextLesson) {
      router.push(`/student/lesson/${lesson.nextLesson.id}`);
    }
  };

  const handlePrevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(i => i - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // ── Loading / error states ────────────────────────────────
  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '85vh', background: 'var(--surface-0)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%' }} className="animate-spin" />
          <p style={{ fontSize: 13, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>Загрузка материалов ilmhona...</p>
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center', background: 'var(--surface-0)' }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 12 }}>Урок не найден</h2>
        <Link href="/student/course" style={{ color: 'var(--accent)', fontSize: 13 }}>← Вернуться к программе курса</Link>
      </div>
    );
  }

  const currentStep = lesson.steps[currentStepIndex];

  let parsedTestCases: any[] = [];
  if (currentStep?.stepType === 'CODE_PRACTICE' && currentStep?.testCases) {
    try {
      const p = JSON.parse(currentStep.testCases);
      parsedTestCases = Array.isArray(p) ? p : [];
    } catch { parsedTestCases = []; }
  }

  const sStyle = (bg: string, border?: string): React.CSSProperties => ({
    background: bg,
    borderRight: border ? `1px solid ${border}` : undefined,
  });

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--surface-0)', color: 'var(--text-1)' }}>

      {/* ── TOP HEADER ──────────────────────────────────────── */}
      <header style={{
        height: 52,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 14px',
        background: 'var(--surface-1)',
        borderBottom: '1px solid var(--border)',
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'baseline', textDecoration: 'none', marginRight: 4 }}>
            <span style={{ fontSize: 17, fontWeight: 900, letterSpacing: -0.5, color: 'var(--text-1)' }}>ilm</span>
            <span style={{ fontSize: 17, fontWeight: 900, letterSpacing: -0.5, color: 'var(--accent)' }}>hona</span>
          </Link>

          {/* Sidebar toggle */}
          <button onClick={() => setSidebarOpen(o => !o)} title="Оглавление курса"
            style={{ padding: '5px 7px', borderRadius: 7, border: 'none', background: 'transparent', cursor: 'pointer', color: sidebarOpen ? 'var(--accent)' : 'var(--text-2)' }}>
            {sidebarOpen ? <PanelLeftClose style={{ width: 17, height: 17 }} /> : <PanelLeftOpen style={{ width: 17, height: 17 }} />}
          </button>

          <Link href="/student/course" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12.5, color: 'var(--text-2)', textDecoration: 'none' }}>
            <ArrowLeft style={{ width: 14, height: 14 }} />
            <span className="hidden sm:inline">К курсу</span>
          </Link>

          <div style={{ width: 1, height: 14, background: 'var(--border)' }} />

          <h1 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 340, margin: 0 }}>
            {lesson.title}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {/* Workspace mode buttons (CODE only) */}
          {currentStep?.stepType === 'CODE_PRACTICE' && (
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--surface-3)', border: '1px solid var(--border)', borderRadius: 7, overflow: 'hidden', fontSize: 11.5, fontWeight: 600 }}>
              {(['split', 'task-only', 'editor-only'] as const).map(mode => {
                const labels: Record<string, any> = { 'split': [<Columns key="c" style={{ width: 12, height: 12 }} />, 'Сплит'], 'task-only': [<FileText key="f" style={{ width: 12, height: 12 }} />, 'Условие'], 'editor-only': [<Code2 key="e" style={{ width: 12, height: 12 }} />, 'Код'] };
                return (
                  <button key={mode} onClick={() => setWorkspaceMode(mode)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4, padding: '4px 9px',
                      border: 'none', cursor: 'pointer', transition: 'all 0.12s',
                      background: workspaceMode === mode ? 'var(--accent)' : 'transparent',
                      color: workspaceMode === mode ? '#fff' : 'var(--text-2)',
                    }}>
                    {labels[mode][0]}<span className="hidden lg:inline">{labels[mode][1]}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Theme toggle */}
          <button onClick={toggleTheme} title="Переключить тему"
            style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--surface-raised)', cursor: 'pointer', color: 'var(--text-2)' }}>
            {theme === 'dark' ? <Sun style={{ width: 15, height: 15, color: '#fbbf24' }} /> : <Moon style={{ width: 15, height: 15 }} />}
          </button>

          {/* Fullscreen */}
          <button onClick={toggleFullscreen} title="На весь экран"
            style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid var(--border)', background: 'var(--surface-raised)', cursor: 'pointer', color: 'var(--text-2)' }}>
            {isFullscreen ? <Minimize2 style={{ width: 15, height: 15 }} /> : <Maximize2 style={{ width: 15, height: 15 }} />}
          </button>
        </div>
      </header>

      {/* ── MAIN CONTENT ────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

        {/* ── LEFT SIDEBAR ────────────────────────────────────── */}
        {sidebarOpen && (
          <aside style={{
            width: 280,
            background: 'var(--surface-1)',
            borderRight: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            height: 'calc(100vh - 52px)',
            position: 'sticky',
            top: 52,
            overflowY: 'auto',
          }}>
            {/* Sidebar header */}
            <div style={{
              padding: '12px 14px',
              borderBottom: '1px solid var(--border)',
              background: 'var(--surface-0)',
              flexShrink: 0,
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--accent)', marginBottom: 2 }}>
                C++ для начинающих
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-1)' }}>24 темы · 8 недель</span>
                <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--success)' }}>
                  {sidebarData?.completedLessons || 0}/24
                </span>
              </div>
              {/* Overall progress bar */}
              <div style={{ marginTop: 8, height: 3, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  background: 'var(--success)',
                  borderRadius: 2,
                  width: `${sidebarData ? Math.round((sidebarData.completedLessons / sidebarData.totalLessons) * 100) : 0}%`,
                  transition: 'width 0.4s',
                }} />
              </div>
            </div>

            {/* Modules accordion */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
              {sidebarData?.modules?.map((mod: any) => {
                const isExpanded = expandedModules[mod.id] ?? false;
                const hasActive = mod.lessons?.some((l: any) => l.id === lessonId);

                return (
                  <div key={mod.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <button
                      onClick={() => setExpandedModules(p => ({ ...p, [mod.id]: !p[mod.id] }))}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 14px', border: 'none', cursor: 'pointer', textAlign: 'left',
                        background: hasActive ? 'var(--accent-dim)' : 'transparent',
                        transition: 'background 0.12s',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--accent)', marginBottom: 2 }}>
                          Неделя {mod.weekNumber}
                        </div>
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {mod.title}
                        </div>
                      </div>
                      {isExpanded
                        ? <ChevronDown style={{ width: 14, height: 14, color: 'var(--accent)', flexShrink: 0, marginLeft: 6 }} />
                        : <ChevronRight style={{ width: 14, height: 14, color: 'var(--text-3)', flexShrink: 0, marginLeft: 6 }} />}
                    </button>

                    {isExpanded && (
                      <div style={{ paddingLeft: 8, paddingRight: 6, paddingBottom: 4 }}>
                        {mod.lessons?.map((les: any) => {
                          const isCurrent = les.id === lessonId;
                          const isDone = les.isCompleted;
                          return (
                            <Link
                              key={les.id}
                              href={`/student/lesson/${les.id}`}
                              style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '6px 8px', borderRadius: 6, textDecoration: 'none', fontSize: 12,
                                marginBottom: 1, transition: 'all 0.12s',
                                background: isCurrent ? 'rgba(0,168,232,0.15)' : 'transparent',
                                color: isCurrent ? 'var(--accent)' : isDone ? 'var(--text-2)' : 'var(--text-2)',
                                borderLeft: isCurrent ? '2px solid var(--accent)' : '2px solid transparent',
                                fontWeight: isCurrent ? 700 : 500,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                                {isDone
                                  ? <Check style={{ width: 12, height: 12, color: 'var(--success)', flexShrink: 0 }} />
                                  : <span style={{ width: 6, height: 6, borderRadius: '50%', background: isCurrent ? 'var(--accent)' : 'var(--text-3)', flexShrink: 0 }} />}
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11.5 }}>
                                  {les.title}
                                </span>
                              </div>
                              <span style={{ fontSize: 10.5, fontFamily: 'var(--font-mono)', color: 'var(--text-3)', flexShrink: 0, marginLeft: 4 }}>
                                {les.completedSteps ?? 0}/{les.totalSteps ?? 16}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Sidebar bottom: lesson progress */}
            <div style={{
              padding: '10px 14px',
              background: 'var(--surface-0)',
              borderTop: '1px solid var(--border)',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--text-2)', marginBottom: 6 }}>
                <span>Прогресс темы:</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--success)' }}>
                  {lesson.completedSteps || 0} / {lesson.steps.length} этапов
                </span>
              </div>
              <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{
                  height: '100%', borderRadius: 2, background: 'var(--success)',
                  width: `${lesson.steps.length > 0 ? Math.round(((lesson.completedSteps || 0) / lesson.steps.length) * 100) : 0}%`,
                  transition: 'width 0.4s',
                }} />
              </div>
            </div>
          </aside>
        )}

        {/* ── MAIN WORKSPACE ─────────────────────────────────── */}
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, background: 'var(--surface-2)', overflow: 'hidden' }}>

          {/* Step stepper bar */}
          <div style={{
            padding: '8px 16px',
            background: 'var(--surface-1)',
            borderBottom: '1px solid var(--border)',
            flexShrink: 0,
          }}>
            <StepStepper
              steps={lesson.steps}
              currentStepIndex={currentStepIndex}
              lessonTitle={lesson.title}
              onSelectStep={idx => { setCurrentStepIndex(idx); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            />
          </div>

          {/* Step content */}
          <div ref={containerRef} style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>

            {/* ── THEORY / SUMMARY step ──────────────────── */}
            {(currentStep?.stepType === 'THEORY' || currentStep?.stepType === 'SUMMARY') && (
              <div style={{ flex: 1, overflowY: 'auto' }}>
                <div style={{ maxWidth: 800, margin: '0 auto', padding: '28px 32px' }}>
                  {/* Step header */}
                  <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 18, marginBottom: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{
                        fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em',
                        background: 'var(--accent-dim)', color: 'var(--accent)',
                        border: '1px solid rgba(0,168,232,0.25)', borderRadius: 5, padding: '2px 9px',
                      }}>
                        Этап {currentStepIndex + 1} из {lesson.steps.length}
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
                        {currentStep.title?.includes('Итоги') ? 'Итоги темы' : currentStep.title?.includes('Пример') ? 'Пример кода' : 'Теория'}
                      </span>
                    </div>
                    <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-1)', margin: 0, lineHeight: 1.3 }}>
                      {currentStep.title?.replace(/^[📖💡💻❓🏁]\s*\d*[:.]?\s*/, '')}
                    </h1>
                  </div>

                  {/* Content */}
                  <MarkdownView content={currentStep.content} />

                  {/* Action bar */}
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginTop: 32, paddingTop: 20, borderTop: '1px solid var(--border)',
                  }}>
                    <div>
                      {currentStep.isCompleted ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--success)', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 7, padding: '6px 12px' }}>
                          <CheckCircle2 style={{ width: 15, height: 15 }} /> Этап пройден
                        </span>
                      ) : (
                        <button
                          onClick={() => handleCompleteStep(currentStep.id, 10)}
                          style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--text-2)', background: 'var(--surface-raised)', border: '1px solid var(--border)', borderRadius: 7, padding: '7px 14px', cursor: 'pointer' }}
                        >
                          <Check style={{ width: 14, height: 14 }} /> Отметить изученным
                        </button>
                      )}
                    </div>
                    <button
                      onClick={handleNextStep}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 20px', cursor: 'pointer', boxShadow: '0 2px 10px rgba(0,168,232,0.3)' }}
                    >
                      {currentStepIndex < lesson.steps.length - 1 ? 'Следующий этап' : 'Завершить тему'}
                      <ArrowRight style={{ width: 15, height: 15 }} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ── CODE PRACTICE step ─────────────────────── */}
            {currentStep?.stepType === 'CODE_PRACTICE' && (
              <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 600 }}>
                {/* Center: Problem statement */}
                {workspaceMode !== 'editor-only' && (
                  <div style={{
                    width: workspaceMode === 'task-only' ? '100%' : `${splitPercent}%`,
                    background: 'var(--surface-2)',
                    borderRight: '1px solid var(--border)',
                    overflowY: 'auto',
                    padding: '20px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 16,
                  }}>
                    {/* Problem header */}
                    <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 14 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid rgba(0,168,232,0.25)', borderRadius: 5, padding: '2px 9px' }}>
                          Практика · Шаг {currentStepIndex + 1}
                        </span>
                        <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-3)', fontWeight: 600 }}>+{currentStep.maxScore || 10} баллов</span>
                      </div>
                      <h2 style={{ fontSize: 21, fontWeight: 800, color: 'var(--text-1)', margin: 0, lineHeight: 1.3 }}>
                        {currentStep.title?.replace(/^[📖💡💻❓🏁]\s*\d*[:.]?\s*/, '')}
                      </h2>
                    </div>

                    {/* Task content */}
                    <MarkdownView content={currentStep.content} />

                    {/* Collapsible sample test cases table */}
                    {parsedTestCases.filter(t => !t.isHidden).length > 0 && (
                      <div style={{ border: '1px solid var(--border)', borderRadius: 9, overflow: 'hidden', background: 'var(--surface-1)' }}>
                        <button
                          onClick={() => setSamplesExpanded(e => !e)}
                          style={{
                            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            padding: '9px 14px', border: 'none', cursor: 'pointer', background: 'transparent',
                            fontSize: 12.5, fontWeight: 700, color: 'var(--text-1)',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
                            <span>Тестовые данные ({parsedTestCases.filter(t => !t.isHidden).length} {parsedTestCases.filter(t => !t.isHidden).length === 1 ? 'пример' : 'примера'})</span>
                          </div>
                          {samplesExpanded
                            ? <ChevronDown style={{ width: 15, height: 15, color: 'var(--text-3)' }} />
                            : <ChevronRight style={{ width: 15, height: 15, color: 'var(--text-3)' }} />}
                        </button>

                        {samplesExpanded && (
                          <div style={{ borderTop: '1px solid var(--border)', overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, fontFamily: 'var(--font-mono)' }}>
                              <thead>
                                <tr style={{ background: 'var(--surface-0)' }}>
                                  <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)', width: 60, borderBottom: '1px solid var(--border)' }}>№</th>
                                  <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)', borderBottom: '1px solid var(--border)' }}>Входные данные</th>
                                  <th style={{ padding: '8px 12px', textAlign: 'left', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-3)', borderBottom: '1px solid var(--border)' }}>Выходные данные</th>
                                </tr>
                              </thead>
                              <tbody>
                                {parsedTestCases.filter(t => !t.isHidden).map((tc: any, i: number) => (
                                  <tr key={i} style={{ borderBottom: i < parsedTestCases.filter(t => !t.isHidden).length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                                    <td style={{ padding: '9px 12px', color: 'var(--text-3)', fontWeight: 700 }}>{i + 1}</td>
                                    <td style={{ padding: '9px 12px', color: 'var(--text-1)', whiteSpace: 'pre-wrap', verticalAlign: 'top' }}>
                                      {tc.input || <span style={{ color: 'var(--text-3)', fontStyle: 'italic' }}>(пусто)</span>}
                                    </td>
                                    <td style={{ padding: '9px 12px', color: 'var(--success)', whiteSpace: 'pre-wrap', verticalAlign: 'top' }}>
                                      {tc.expectedOutput}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Draggable resizer */}
                {workspaceMode === 'split' && (
                  <div
                    className="resizer-handle"
                    onMouseDown={handleMouseDown}
                    onDoubleClick={() => setSplitPercent(50)}
                    title="Тяните для изменения ширины. Двойной клик = 50/50"
                  />
                )}

                {/* Right: Code editor */}
                {workspaceMode !== 'task-only' && (
                  <div style={{
                    width: workspaceMode === 'editor-only' ? '100%' : `${100 - splitPercent}%`,
                    display: 'flex',
                    flexDirection: 'column',
                    background: 'var(--surface-3)',
                    overflow: 'hidden',
                  }}>
                    <CodeEditor
                      stepId={currentStep.id}
                      initialCode={currentStep.userCode || currentStep.starterCode}
                      starterCode={currentStep.starterCode}
                      testCases={parsedTestCases}
                      onSubmissionSuccess={score => handleCompleteStep(currentStep.id, score)}
                      className="flex-1"
                    />
                  </div>
                )}
              </div>
            )}

            {/* ── QUIZ step ──────────────────────────────── */}
            {currentStep?.stepType === 'QUIZ' && (
              <div style={{ flex: 1, overflowY: 'auto' }}>
                <div style={{ maxWidth: 760, margin: '0 auto', padding: '24px 28px' }}>
                  <QuizStep
                    quizDataJson={currentStep.quizData}
                    isCompleted={currentStep.isCompleted}
                    onComplete={score => handleCompleteStep(currentStep.id, score)}
                    onNextStep={handleNextStep}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── FOOTER NAV ────────────────────────────────── */}
          <div style={{
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            background: 'var(--surface-1)',
            borderTop: '1px solid var(--border)',
            flexShrink: 0,
          }}>
            <button
              onClick={handlePrevStep}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: 'var(--text-2)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '5px 10px', borderRadius: 6 }}
            >
              <ArrowLeft style={{ width: 14, height: 14 }} /> Предыдущий
            </button>

            <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-3)' }}>
              {currentStepIndex + 1} / {lesson.steps.length}
            </span>

            <button
              onClick={handleNextStep}
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 700, background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 7, padding: '7px 16px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,168,232,0.25)' }}
            >
              {currentStepIndex < lesson.steps.length - 1 ? 'Следующий' : lesson.nextLesson ? 'Следующий урок' : 'Завершить'}
              <ArrowRight style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
