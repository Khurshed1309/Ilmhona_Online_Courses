'use client';

import IlmhonaLogo from '@/components/IlmhonaLogo';
import { lessonHref, publicLessonId, storedLessonId, storedStepId } from '@/lib/lesson-address.cjs';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { parseDocument } from 'htmlparser2';
import { findOne, textContent } from 'domutils';
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleDashed, Clipboard, Columns3, Search, Sun, Moon, Trophy, X } from 'lucide-react';
import PageSkeleton from '@/components/PageSkeleton';
import ExamClock from '@/components/ExamClock';
import type { ExamInfo } from '@/lib/exam';
import StepStepper, { noGrader, type StepItem } from '@/components/StepStepper';
import CodeEditor, { type TestCase } from '@/components/CodeEditor';
import QuizStep from '@/components/QuizStep';
import MarkdownView from '@/components/MarkdownView';
import StepikMaterial from '@/components/StepikMaterial';
import StepikExercise from '@/components/StepikExercise';
import { stepikLabels, type StepikData } from '@/lib/stepik';
import PythonReference from '@/components/PythonReference';
import ResizeHandle from '@/components/ResizeHandle';
import StudyMetrics from '@/components/StudyMetrics';
import { summarizeStudyCounts } from '@/lib/study-metrics';
import { isStudyBoolean, isStudyString, readStudyPreference, useStudyPreference, writeStudyPreference } from '@/lib/study-preferences';
import StudyDrawer from '@/components/StudyDrawer';
import { courseHref, lastLessonKey } from '@/lib/courses';
import { plural } from '@/lib/format';
import { useTheme } from '@/components/ThemeProvider';
import { prepareGuestDraftHandoff } from '@/lib/code-drafts';
import { authHref, safeAuthReturnTo } from '@/lib/auth-return';
import pythonHints from '@/data/stepik-58852/practice-hints.json';
import s from './lesson.module.css';

const practiceHints: Record<string, string[]> = pythonHints;

const NARROW_QUERY = '(max-width: 800px)';
const DEFAULT_SPLIT = 42;
const isSplitRatio = (value: unknown): value is number => typeof value === 'number' && value >= 30 && value <= 60;
const stepPreference = (lessonId: string, owner = 'guest') => 'step:' + owner + ':' + lessonId;
const DIFFICULTY = /^>\s*\*\*Сложность:\*\*\s*(.+)\n?/m;
type MobileView = 'task' | 'code' | 'result';

interface Step extends StepItem {
  content: string;
  maxScore: number;
  score?: number;
  testCases?: string;
  quizData?: string;
  hasSolution?: boolean;
  userCode?: string | null;
  userCodeUpdatedAt?: string | null;
  starterCode?: string;
  stepik?: StepikData;
}
interface OutlineLesson { id: string; title: string; isCompleted: boolean; completedSteps?: number; totalSteps?: number }
interface Outline {
  completedLessons: number;
  totalLessons: number;
  modules: { id: string; title: string; lessons: OutlineLesson[] }[];
}
type ExamGate = { exam: ExamInfo; title: string; courseSlug: string; weekNumber: number };

interface Lesson {
  exam?: ExamInfo | null;
  id: string;
  title: string;
  courseSlug: string;
  courseTitle: string;
  module: { id: string; title: string };
  language: 'python' | 'cpp';
  draftOwner?: string;
  historicalProgress?: number;
  steps: Step[];
  prevLesson?: OutlineLesson;
  nextLesson?: OutlineLesson;
}

const cleanTitle = (value: string) => value.replace(/^\p{Extended_Pictographic}️?\s*/u, '');
const normalizedHeading = (value: string) => cleanTitle(value).normalize('NFKC')
  .replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/gu, ' ').trim().toLocaleLowerCase('ru');

function withoutRepeatedHeading(html: string, heading: string) {
  const document = parseDocument(html, { withStartIndices: true, withEndIndices: true });
  const first = findOne(node => /^h[1-6]$/.test(node.name), document.children, true);
  if (!first || first.startIndex === null || first.endIndex === null ||
      normalizedHeading(textContent(first)) !== normalizedHeading(heading)) return html;
  // Remove only a leading text heading; links, media and preceding material retain their meaning.
  const meaningfulElement: Parameters<typeof findOne>[0] = node =>
    /^(?:img|svg|math|video|audio|iframe|canvas|object|embed|input|table|pre|ul|ol|blockquote|hr)$/.test(node.name) ||
    node.name === 'a' && Boolean(node.attribs.href);
  const before = parseDocument(html.slice(0, first.startIndex));
  if (textContent(before).trim() || findOne(meaningfulElement, before.children, true) ||
      findOne(meaningfulElement, first.children, true)) return html;
  return html.slice(0, first.startIndex) + html.slice(first.endIndex + 1);
}

function stepFromSearch(search: string, count: number, steps?: Step[]) {
  const direct = new URLSearchParams(search).get('stepId');
  const exact = direct ? steps?.findIndex(step => step.id === storedStepId(direct)) ?? -1 : -1;
  if (exact >= 0) return exact;
  const value = new URLSearchParams(search).get('step');
  const position = value && /^\d+$/.test(value) ? Number(value) : 0;
  return Number.isSafeInteger(position) && position > 0 && position <= count ? position - 1 : null;
}

function locationForStep(index: number) {
  const url = new URL(window.location.href);
  url.searchParams.set('step', String(index + 1));
  url.searchParams.delete('stepId');
  return url.pathname + url.search + url.hash;
}

const currentLocation = () => window.location.pathname + window.location.search + window.location.hash;

function taskCopy(step: Step) {
  const heading = cleanTitle(step.title);
  const parts = heading.split(' · ');
  const homework = parts[0] === 'ДЗ';
  const homeDifficulty = homework && parts.length > 2;
  const difficulty = step.content.match(DIFFICULTY);
  return {
    heading: homework ? parts.slice(homeDifficulty ? 2 : 1).join(' · ') : heading,
    difficulty: homeDifficulty ? parts[1] : difficulty ? cleanTitle(difficulty[1]) : null,
    body: step.content.replace(DIFFICULTY, '').trimStart(),
  };
}

function publicCases(value?: string): TestCase[] {
  try {
    const parsed = JSON.parse(value ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((test: TestCase) => !test.isHidden) : [];
  } catch {
    return [];
  }
}

function CopyText({ value, label }: { value: string; label: string }) {
  const [result, setResult] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setResult('Скопировано');
    } catch {
      setResult('Выделите текст, чтобы скопировать');
    }
  }
  return <button title={result || label} type="button" className={s.copy} onClick={copy} aria-label={label}>
    {result === 'Скопировано' ? <Check size={14} /> : <Clipboard size={14} />}
    {result && <span className="sr-only" role="status">{result}</span>}
  </button>;
}

export default function LessonPlayerPage() {
  const lessonId = storedLessonId(useParams().id as string);
  return <LessonPlayer requestedLessonId={lessonId} />;
}

function LessonPlayer({ requestedLessonId }: { requestedLessonId: string }) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [examGate, setExamGate] = useState<ExamGate | null>(null);
  const [startingExam, setStartingExam] = useState(false);
  const [startError, setStartError] = useState('');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const lessonId = lesson?.id ?? requestedLessonId;
  const changingLesson = lesson !== null && lesson.id !== requestedLessonId;
  const [outline, setOutline] = useState<Outline | null>(null);
  const [index, setIndex] = useState(0);
  const activeStep = useRef(0);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [saveError, setSaveError] = useState('');
  const [returnTo, setReturnTo] = useState('');
  const [guestHandoffError, setGuestHandoffError] = useState('');
  const [milestone, setMilestone] = useState<{ title: string; section: boolean } | null>(null);
  const completion = useRef<{ id: string; done: boolean } | null>(null);
  const [pendingTheory, setPendingTheory] = useState<ReadonlySet<string>>(() => new Set());
  const [narrow, setNarrow] = useState(false);
  const [mobileView, setMobileView] = useState<MobileView>('task');
  const [split, setSplit] = useStudyPreference('split-width', DEFAULT_SPLIT, isSplitRatio);
  const [splitStepik, setSplitStepik] = useStudyPreference('split-mode', false, isStudyBoolean);
  const [sidebar, setSidebar] = useStudyPreference('outline-pinned', true, isStudyBoolean);
  const [search, setSearch] = useState('');
  const contents = useRef<HTMLDialogElement>(null);
  const outlinePanel = useRef<HTMLElement>(null);
  const lessonBody = useRef<HTMLDivElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const statement = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const navigation = useRef(0);
  const drafts = useRef(new Map<string, string>());
  const loadedPath = useRef('');
  const savePending = useRef(new Set<string>());
  const refreshExam = useCallback(() => {
    setLesson(null);
    setLoading(true);
    setAttempt(value => value + 1);
  }, []);
  useEffect(() => () => { navigation.current++; }, []);

  const selectStep = useCallback((next: number, historyMode: 'push' | 'restore' = 'push') => {
    if (!lesson || changingLesson) return;
    const nextStep = lesson.steps[next];
    if (!nextStep) return;
    const changed = next !== activeStep.current;
    const destination = locationForStep(next);
    if (destination !== currentLocation()) {
      if (historyMode === 'push' && changed) window.history.pushState(window.history.state, '', destination);
      else window.history.replaceState(window.history.state, '', destination);
    }
    setReturnTo(destination);
    if (changed || historyMode === 'restore') navigation.current++;
    if (!changed) return;
    writeStudyPreference(stepPreference(lessonId, lesson.draftOwner), nextStep.id);
    activeStep.current = next;
    setIndex(next);
    setSaveError('');
    setGuestHandoffError('');
    setMobileView('task');
    statement.current?.scrollTo({ top: 0 });
    lessonBody.current?.scrollTo({ top: 0, behavior: 'instant' });
    const selected = navigation.current;
    requestAnimationFrame(() => { if (selected === navigation.current) title.current?.focus({ preventScroll: true }); });
  }, [lesson, lessonId, changingLesson]);

  useEffect(() => {
    const controller = new AbortController();
    const requestPath = window.location.pathname;
    navigation.current++;
    setLoading(true);
    setFailure('');
    setExamGate(null);
    setStartError('');
    setSaveError('');
    setGuestHandoffError('');
    setMobileView('task');
    setSearch('');

    async function load() {
      try {
        const res = await fetch('/api/course/lesson/' + encodeURIComponent(publicLessonId(requestedLessonId)), { signal: controller.signal });
        const data = await res.json();
        if (controller.signal.aborted || window.location.pathname !== requestPath) return;
        if ((res.status === 401 || res.status === 423) && data.exam) {
          setLesson(null);
          setExamGate(data);
          return;
        }
        if (!res.ok || !data.lesson) throw new Error(data.error || 'Не удалось открыть урок.');
        if (data.lesson.draftOwner) {
          try { localStorage.setItem(lastLessonKey(data.lesson.draftOwner), requestedLessonId); } catch {}
        }
        setLesson(data.lesson);
        setOutline(data.sidebar);
        const steps: Step[] = data.lesson.steps;
        const resume = steps.some(step => step.isCompleted)
          ? steps.findIndex(step => !step.isCompleted && !noGrader(step))
          : steps.findIndex(step => !step.isCompleted);
        const lastStep = readStudyPreference(stepPreference(requestedLessonId, data.lesson.draftOwner), '', isStudyString);
        const restored = steps.findIndex(step => step.id === lastStep);
        const linkedIndex = stepFromSearch(window.location.search, steps.length, steps);
        const selected = linkedIndex ?? (restored >= 0 ? restored : Math.max(0, resume));
        loadedPath.current = requestPath;
        const destination = locationForStep(selected);
        // Give the initial history entry an exact step, so Back never falls back to a newer preference.
        if (destination !== currentLocation()) window.history.replaceState(window.history.state, '', destination);
        setReturnTo(destination);
        activeStep.current = selected;
        setIndex(selected);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLesson(null);
          setFailure(error instanceof Error ? error.message : 'Не удалось открыть урок.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [requestedLessonId, attempt]);

  useEffect(() => {
    const restore = () => {
      if (!lesson || changingLesson || window.location.pathname !== loadedPath.current) return;
      // History traversal restores position only; it never calls next() or writes course progress.
      selectStep(stepFromSearch(window.location.search, lesson.steps.length, lesson.steps) ?? 0, 'restore');
    };
    const syncHash = () => {
      if (lesson && !changingLesson && window.location.pathname === loadedPath.current) setReturnTo(locationForStep(activeStep.current));
    };
    window.addEventListener('popstate', restore);
    window.addEventListener('hashchange', syncHash);
    return () => {
      window.removeEventListener('popstate', restore);
      window.removeEventListener('hashchange', syncHash);
    };
  }, [lesson, changingLesson, selectStep]);

  useEffect(() => {
    lessonBody.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [lessonId]);

  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const sync = () => setNarrow(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!narrow || !viewport) return;
    const sync = () => {
      if (viewport.scale === 1) document.documentElement.style.setProperty('--study-height', viewport.height + 'px');
    };
    sync();
    viewport.addEventListener('resize', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      document.documentElement.style.removeProperty('--study-height');
    };
  }, [narrow]);

  useEffect(() => {
    const panel = outlinePanel.current;
    if (!sidebar || narrow || !panel) return;
    const active = panel.querySelector<HTMLElement>('[aria-current="page"]');
    if (active && active.offsetTop > panel.clientHeight * .72) {
      panel.scrollTop += active.getBoundingClientRect().top - panel.getBoundingClientRect().top - panel.clientHeight * .48;
    }
  }, [sidebar, narrow, lesson?.title]);

  useEffect(() => {
    if (!lesson) return;
    const eligible = lesson.steps.filter(step => !noGrader(step));
    const done = eligible.length > 0 && eligible.every(step => step.isCompleted);
    const previous = completion.current;
    completion.current = { id: lesson.id, done };
    if (!done || previous?.id !== lesson.id || previous.done) return;
    const others = outline?.modules.find(module => module.id === lesson.module.id)?.lessons;
    const section = Boolean(others?.some(item => item.id === lesson.id) &&
      others.every(item => item.id === lesson.id || !item.totalSteps || item.isCompleted));
    setMilestone({ title: section ? lesson.module.title : lesson.title, section });
  }, [lesson, outline]);

  useEffect(() => {
    if (!milestone) return;
    const timer = setTimeout(() => setMilestone(null), 7000);
    return () => clearTimeout(timer);
  }, [milestone]);

  function markComplete(stepId: string, score: number) {
    setLesson(previous => previous && ({
      ...previous,
      steps: previous.steps.map(step => step.id === stepId
        ? { ...step, isCompleted: true, score: Math.max(step.score ?? 0, score) }
        : step),
    }));
  }

  function rememberServerCode(savedLesson: string, stepId: string, code: string, updatedAt: string) {
    const savedTime = Date.parse(updatedAt);
    if (!Number.isFinite(savedTime)) return;
    setLesson(previous => {
      if (!previous || previous.id !== savedLesson) return previous;
      const savedStep = previous.steps.find(item => item.id === stepId);
      if (!savedStep || savedStep.userCodeUpdatedAt && Date.parse(savedStep.userCodeUpdatedAt) > savedTime) return previous;
      return { ...previous, steps: previous.steps.map(item => item.id === stepId
        ? { ...item, userCode: code, userCodeUpdatedAt: updatedAt }
        : item) };
    });
  }

  async function saveStep(stepId: string, answers?: unknown) {
    const res = await fetch('/api/student/step-complete', {
      signal: AbortSignal.timeout(18_000),
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepId, answers, expectedUserId: lesson?.draftOwner }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 401) { signInAndContinue(); throw new Error('Сессия завершилась. Войдите, чтобы сохранить ответ.'); }
    if (!res.ok || !data?.success) throw new Error(data?.error || 'Не удалось сохранить результат шага.');
    if (data.stepCompleted) markComplete(stepId, data.score);
    return data;
  }

  async function beginExam(moduleId: string) {
    setStartingExam(true);
    setStartError('');
    try {
      const response = await fetch('/api/course/exam/' + encodeURIComponent(moduleId), { method: 'POST' });
      const data = await response.json();
      if (!response.ok || !data.exam) throw new Error(data.error || 'Не удалось начать работу.');
      refreshExam();
    } catch (error) {
      setStartError(error instanceof Error ? error.message : 'Не удалось начать работу.');
    } finally { setStartingExam(false); }
  }

  if (examGate && !lesson && !loading) {
    const { exam, title, courseSlug, weekNumber } = examGate;
    return <div className="page page-narrow">
      <section className="card card-pad">
        <h1 className="h1">{title}</h1>
        {exam.state === 'expired' ? <p role="status">Время вышло. Попытка закрыта. Принятые ответы и баллы сохранены.</p>
          : exam.state === 'completed' ? <p role="status">Итоговая работа пройдена. Результаты сохранены.</p>
            : <p>На всю работу даётся 4 часа и одна попытка. Отсчёт пойдёт после старта и продолжится, даже если закрыть или обновить страницу. После окончания времени новые ответы не принимаются.</p>}
        {startError && <p className="alert alert-danger" role="alert">{startError}</p>}
        <div className="row gap-12">
          {exam.state === 'ready' && <button className="btn btn-primary" type="button" disabled={startingExam}
            onClick={() => void beginExam(exam.moduleId)}>{startingExam ? 'Начинаем…' : 'Начать итоговую работу'}</button>}
          {exam.state === 'sign_in' && <Link className="btn btn-primary" href={authHref('login', lessonHref(requestedLessonId))}>Войти для прохождения</Link>}
          {(exam.state === 'expired' || exam.state === 'completed') && <Link href="/student/progress" className="btn btn-secondary">Моя успеваемость</Link>}
          <Link href={courseHref(courseSlug) + '#week-' + weekNumber} className="card-link">К разделам курса</Link>
        </div>
      </section>
    </div>;
  }

  if (loading && !lesson) return <PageSkeleton label="Загрузка урока" variant="lesson" />;
  if (!lesson || !lesson.steps[index]) {
    return <div className="page page-narrow">
      <h1 className="h1">{failure || 'Урок недоступен'}</h1>
      <div className="row gap-12"><button className="btn btn-primary" onClick={() => setAttempt(value => value + 1)}>Повторить</button><Link href="/student/course" className="card-link">К списку уроков</Link></div>
    </div>;
  }

  const step = lesson.steps[index];
  const saving = pendingTheory.has(step.id);
  const code = step.stepType === 'CODE_PRACTICE';
  const quiz = step.stepType === 'QUIZ';
  const cases = code ? publicCases(step.testCases) : [];
  const imported = step.stepik;
  const showSidebar = !narrow && sidebar;
  const isInteraction = Boolean(imported && step.stepType.startsWith('STEPIK_'));
  const singleColumn = Boolean(imported && (!splitStepik || narrow));
  const splitWorkspace = code && !singleColumn;
  const canSubmit = lesson.exam?.state !== 'review' && (!imported || imported.grading === 'verified');
  const hints = practiceHints[step.id];
  const visibleExamples = imported ? cases.filter(sample => sample.origin === 'stepik-sample') : cases;
  const task = imported ? { heading: step.title, difficulty: null, body: step.content } : taskCopy(step);
  const taskHeading = imported && step.title.startsWith(lesson.title + ' · ') ? lesson.title : task.heading;
  const taskHtml = imported && code ? withoutRepeatedHeading(step.content, taskHeading) : step.content;
  const last = index === lesson.steps.length - 1;
  const nextLabel = last ? (lesson.nextLesson ? 'Следующий урок' : 'К курсу') : 'Дальше';

  function signInAndContinue() {
    const destination = safeAuthReturnTo(locationForStep(index));
    if (!destination) {
      setGuestHandoffError('Не удалось определить адрес возврата. Скопируйте код перед входом.');
      return;
    }
    if (code && !prepareGuestDraftHandoff({ stepId: step.id, returnTo: destination, code: drafts.current.get(step.id) })) {
      setGuestHandoffError('Не удалось сохранить черновик. Скопируйте код перед входом.');
      return;
    }
    router.push(authHref('login', destination));
  }

  async function next() {
    if (savePending.current.has(step.id) || !lesson) return;
    const selected = navigation.current;
    if ((!imported ? !code && !quiz : ['THEORY', 'VIDEO'].includes(step.stepType)) && !step.isCompleted && lesson.draftOwner && lesson.exam?.state !== 'review') {
      savePending.current.add(step.id);
      setPendingTheory(new Set(savePending.current));
      setSaveError('');
      try { await saveStep(step.id); }
      catch (reason) {
        if (selected === navigation.current) setSaveError(reason instanceof Error ? reason.message : 'Не удалось сохранить результат шага.');
        return;
      } finally {
        savePending.current.delete(step.id);
        setPendingTheory(new Set(savePending.current));
      }
      if (selected !== navigation.current) return;
    }
    if (last) router.push(lesson.nextLesson ? lessonHref(lesson.nextLesson.id) : courseHref(lesson.courseSlug));
    else selectStep(index + 1);
  }

  function previous() {
    if (index > 0) selectStep(index - 1);
    else if (lesson?.prevLesson) router.push(lessonHref(lesson.prevLesson.id));
  }

  const nav = (
    <nav className={s.sequence} aria-label="Переходы между шагами">
      <button type="button" className="btn btn-ghost btn-sm" disabled={index === 0 && !lesson.prevLesson || saving}
        onClick={previous}><ArrowLeft size={16} /> Назад</button>
      <button type="button" className={`btn btn-sm ${quiz && !step.isCompleted ? 'btn-ghost' : 'btn-primary'}`} disabled={saving} onClick={() => void next()}>
        {saving && <span className="button-spinner" aria-hidden />}{saving ? 'Сохраняем…' : nextLabel} <ArrowRight size={16} />
      </button>
    </nav>
  );
  const key = search.trim().toLocaleLowerCase('ru');
  const availableSteps = lesson.steps.filter(item => !noGrader(item));
  const finishedSteps = availableSteps.filter(item => item.isCompleted).length;
  const currentFinished = availableSteps.length > 0 && finishedSteps === availableSteps.length;
  const ungradedSteps = lesson.steps.length - availableSteps.length;
  const stepProgressText = availableSteps.length > 0
    ? `Пройдено ${finishedSteps} из ${availableSteps.length} ${plural(availableSteps.length, 'шага', 'шагов', 'шагов')}${ungradedSteps ? ` · ${ungradedSteps} без зачёта` : ''}`
    : 'Шаги доступны для изучения без зачёта';
  const wasFinished = outline?.modules.some(module => module.lessons.some(item => item.id === lessonId && item.isCompleted));
  const finishedLessons = (outline?.completedLessons ?? 0) + (currentFinished && !wasFinished ? 1 : 0);

  const study = summarizeStudyCounts(lesson.steps.map(item => ({
    eligible: !noGrader(item), completed: Boolean(item.isCompleted),
    exercise: !['THEORY', 'VIDEO', 'SUMMARY'].includes(item.stepType), score: item.score, maxScore: item.maxScore,
  })));
  function lessonState(item: OutlineLesson) {
    const active = item.id === lessonId;
    const total = active ? availableSteps.length : item.totalSteps ?? 0;
    const done = active ? finishedSteps : item.completedSteps ?? 0;
    const complete = item.isCompleted || active && currentFinished;
    const state = total === 0 ? 'unavailable' : complete ? 'done' : done ? 'started' : 'new';
    return { done, total, complete, state };
  }
  const courseOutline = <>
    <div className={s.outlineIntro}>
      <p className={s.drawerCourse}>{lesson.courseTitle}</p>
      <div className={s.courseProgress}>
        <span>Пройдено уроков</span><strong>{finishedLessons} из {outline?.totalLessons ?? 0}</strong>
        <div className={s.meter} aria-hidden><span style={{ width: (outline?.totalLessons ? finishedLessons / outline.totalLessons * 100 : 0) + '%' }} /></div>
      </div>
      <label className={s.find}>
        <Search size={16} aria-hidden />
        <span className="sr-only">Найти урок</span>
        <input type="search" placeholder="Найти урок" className="input input-sm"
          value={search} onChange={event => setSearch(event.target.value)} />
      </label>
    </div>
    {outline?.modules.filter(module => module.lessons.length > 0).map((module, moduleIndex) => {
      const items = module.lessons.filter(item => !key || module.title.toLocaleLowerCase('ru').includes(key) || item.title.toLocaleLowerCase('ru').includes(key));
      if (!items.length) return null;
      const moduleStates = module.lessons.map(lessonState);
      const eligible = moduleStates.filter(item => item.total > 0).length;
      const complete = moduleStates.filter(item => item.total > 0 && item.complete).length;
      return <details className={`${s.outlineModule} motion-disclosure`} key={module.id + ':' + Boolean(key) + ':' + (module.id === lesson.module.id)} open={Boolean(key) || module.id === lesson.module.id}>
        <summary>
          <b aria-hidden className={s.moduleNumber} data-accent={moduleIndex % 4}>{moduleIndex + 1}</b>
          <span>{module.title}</span>
          {eligible > 0 && <small data-done={complete === eligible || undefined} aria-label={`Пройдено уроков: ${complete} из ${eligible}`}>{complete}/{eligible}</small>}
          <ChevronDown size={15} aria-hidden />
        </summary>
        <div className={s.outlineLinks}>
          {items.map(item => {
            const { state, done, total } = lessonState(item);
            const current = item.id === lessonId;
            return <Link key={item.id} href={lessonHref(item.id)} prefetch={false}
              aria-current={current ? 'page' : undefined} data-state={state}
              onClick={() => contents.current?.close()}>
              <span className={s.lessonMark} aria-hidden>
                {state === 'done' ? <Check size={12} strokeWidth={3} />
                  : state === 'unavailable' ? <CircleDashed size={15} />
                  : state === 'started' && <span style={{ width: (done / total * 100) + '%' }} />}
              </span>
              <span>{item.title}</span>
              {(current || state !== 'new') && <small>{state === 'unavailable' ? 'Без зачёта' : state === 'done' ? <span className="sr-only">Пройден</span> : `${done}/${total}`}</small>}
            </Link>;
          })}
        </div>
      </details>;
    })}
    {key && !outline?.modules.some(module => module.title.toLocaleLowerCase('ru').includes(key) ||
        module.lessons.some(item => item.title.toLocaleLowerCase('ru').includes(key))) &&
      <p className={s.emptyOutline}>Уроки не найдены.</p>}
  </>;

  return (
    <div data-language={lesson.language} data-outline={showSidebar ? 'pinned' : undefined} data-loading={changingLesson || undefined} className={`study-surface ${s.player}`}>
      <header className={s.header} data-timed={lesson.exam?.state === 'active' || undefined}>
        <a className="skip-link" href="#lesson-content">К содержимому урока</a>
        <Link className={s.back} href={courseHref(lesson.courseSlug)} prefetch={false} aria-label="Курс">
          <ArrowLeft size={17} /> <span>Курс</span>
        </Link>
        <Link className={s.wordmark} href="/student/dashboard" prefetch={false} aria-label="Ilmhona · мои курсы">
          <IlmhonaLogo />
        </Link>

        {lesson.exam?.state === 'active' && <div className={s.examClock}>
          <span>До конца работы</span> <ExamClock exam={lesson.exam} onExpire={refreshExam} />
        </div>}
        <div className={s.headerActions}>
          <button type="button" className={s.contents} aria-haspopup={narrow ? "dialog" : undefined}
            aria-expanded={narrow ? undefined : showSidebar} aria-label={showSidebar ? "Свернуть содержание курса" : "Содержание курса"}
            onClick={() => { if (narrow) contents.current?.showModal(); else setSidebar(!sidebar); }}>
            <Columns3 size={18} aria-hidden /><span>Содержание</span>
          </button>
          <button type="button" className={s.theme} onClick={toggleTheme}
            title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'} aria-label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}>
            {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>
        </div>
      </header>
      {milestone && <div className={s.milestone}>
        <div role="status"><Trophy size={24} aria-hidden /><span><strong>{milestone.section ? 'Раздел завершён!' : 'Урок завершён!'}</strong>
          <small>{milestone.title}</small></span></div>
        <button className="icon-btn" aria-label="Закрыть поздравление" onClick={() => setMilestone(null)}><X size={17} aria-hidden /></button>
      </div>}
      <div className={s.columns}>
        <div className={s.outlineSlot} inert={!showSidebar}>
          <aside ref={outlinePanel} className={s.sidebar} aria-label="Содержание курса">
            {!narrow && courseOutline}
          </aside>
        </div>
        {narrow && <StudyDrawer ref={contents} title="Содержание курса">{courseOutline}</StudyDrawer>}
        <section id="lesson-content" tabIndex={-1} className={s.lessonPane} aria-label="Учебная область" aria-busy={changingLesson}>
          <div ref={lessonBody} className={s.lessonBody} inert={changingLesson} data-split={splitWorkspace || undefined} data-practice={code || undefined}>
          <div className={s.banner}>
            <div className={s.bannerArt} aria-hidden="true"><i /><i /><i /></div>
            <span>{stepikLabels[step.stepType] ?? (code ? 'Задача' : quiz ? 'Тест' : 'Теория')} · шаг {index + 1} из {lesson.steps.length}</span>
            <h1>{imported || quiz ? lesson.title : cleanTitle(step.title)}</h1>
          </div>
          {lesson.exam?.state === 'review' && <p className={s.importedNotice}>Просмотр итоговой работы для преподавателя.</p>}
          {!lesson.draftOwner && <aside className={s.guestNotice} aria-label="Гостевой режим">
            <p>Гостевой режим · прогресс не сохраняется.</p>
            <button type="button" className="card-link" onClick={signInAndContinue}>Войти и продолжить</button>
            {guestHandoffError && <p role="alert">{guestHandoffError}</p>}
          </aside>}
          <StepStepper key={lessonId} steps={lesson.steps} currentStepIndex={index} onSelectStep={selectStep} />
      {code ? (
        <>
          {splitWorkspace && <div className={s.mobileTabs} role="group" aria-label="Рабочая область">
            {([['task', 'Условие'], ['code', 'Код'], ['result', 'Результат']] as const).map(([view, label]) =>
              <button key={view} type="button" aria-pressed={mobileView === view} onClick={() => setMobileView(view)}>{label}</button>
            )}
          </div>}
          <div ref={region} className={singleColumn ? s.importedFlow : s.workspace} style={{ '--statement': split + '%' } as CSSProperties}>
            <article ref={statement} key={step.id} className={`${s.statement} motion-enter`} hidden={splitWorkspace && narrow && mobileView !== 'task'}>
              {imported && <div className={s.importedLayout}>
                <p className={s.context}>{stepProgressText}</p>
                {!narrow && <button type="button" className="btn btn-ghost btn-sm" aria-pressed={splitStepik}
                  onClick={() => setSplitStepik(!splitStepik)}>{splitStepik ? 'Вертикальный режим' : 'Разделённый экран'}</button>}
                {!narrow && splitWorkspace && <div className={s.resizeControls} aria-label="Ширина условия" role="group">
                  <button type="button" className="btn btn-secondary btn-sm" disabled={split <= 30} onClick={() => setSplit(Math.max(30, split - 4))}>Уже</button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={split >= 60} onClick={() => setSplit(Math.min(60, split + 4))}>Шире</button>
                </div>}
              </div>}
              <h1 ref={title} tabIndex={-1}>{taskHeading}</h1>
              {task.difficulty && <p className={s.difficulty}>{task.difficulty}</p>}
              {imported ? <StepikMaterial html={taskHtml} data={imported} /> : <MarkdownView content={task.body} />}
              {hints?.length > 0 && <section className={s.hints} aria-label="Подсказки">
                <h2>Подсказки</h2>
                {hints.map((hint, position) => <details key={hint}><summary>{position === 0 ? 'С чего начать' : 'Что проверить дальше'}</summary><p>{hint}</p></details>)}
              </section>}
              {imported?.methodReview && canSubmit && <p className={s.context}>
                Соблюдайте указанный в условии способ решения. Преподаватель может проверить алгоритм по вашему коду.
              </p>}
              {imported && !canSubmit && lesson.exam?.state !== 'review' && <aside className={s.importedNotice}>
                <strong>Зачёт пока недоступен</strong>
                <p>Запускайте код с открытыми или своими данными. Можно перейти к следующему шагу.</p>
              </aside>}
              {visibleExamples.length > 0 && !/^\|.*Входные данные/m.test(task.body) &&
                <section className={s.examples} aria-label="Примеры">
                  <h2>Примеры</h2>
                  {imported ? <div className={s.sampleScroll} tabIndex={0} aria-label="Таблица тестовых данных">
                    <table className={s.sampleTable}>
                      <thead><tr><th scope="col">№</th><th scope="col">Входные данные</th><th scope="col">Выходные данные</th></tr></thead>
                      <tbody>{visibleExamples.map((sample, index) => <tr key={index}>
                        <th scope="row">{index + 1}</th>
                        {([['ввод', sample.input], ['вывод', sample.expectedOutput]] as const).map(([label, value]) => <td key={label}>
                          <pre>{value || '—'}</pre>
                          {value && <CopyText value={value} label={`Копировать ${label} примера ${index + 1}`} />}
                        </td>)}
                      </tr>)}</tbody>
                    </table>
                  </div> : visibleExamples.map((sample, position) => <div className={s.example} key={position}>
                    {([['Ввод', sample.input], ['Вывод', sample.expectedOutput]] as const).map(([label, value]) =>
                      <div key={label} className={s.exampleCell}>
                        <div><span>{label} {visibleExamples.length > 1 && position + 1}</span>
                          {value !== '' && <CopyText value={value} label={'Копировать ' + label.toLowerCase() + ' примера ' + (position + 1)} />}
                        </div>
                        <pre tabIndex={0}>{value === '' ? '—' : imported ? value : value.replace(/\n$/, '')}</pre>
                      </div>
                    )}
                  </div>)}
                </section>}
            </article>
            {splitWorkspace && <ResizeHandle orientation="vertical" label="Ширина условия" className={s.divider}
              value={split} min={30} max={60} onChange={setSplit} onReset={() => setSplit(DEFAULT_SPLIT)}
              valueAt={x => {
                const box = region.current?.getBoundingClientRect();
                return box ? (x - box.left) / box.width * 100 : split;
              }} />}
            <div className={s.editorMount} hidden={splitWorkspace && narrow && mobileView === 'task'}>
              <CodeEditor key={step.id} stepId={step.id} language={lesson.language}
                draftOwner={lesson.draftOwner} touchEditor={narrow} inlineIO={singleColumn} canSubmit={canSubmit}
                mobileResult={splitWorkspace && narrow && mobileView === 'result'} onShowResults={() => setMobileView('result')}
                initialCode={drafts.current.get(step.id) ?? step.userCode ?? step.starterCode} starterCode={step.starterCode}
                userCode={step.userCode} userCodeUpdatedAt={step.userCodeUpdatedAt}
                returnTo={returnTo || lessonHref(lessonId) + '?step=' + (index + 1)}
                onDraftChange={code => drafts.current.set(step.id, code)}
                onServerCodeSaved={(code, updatedAt) => rememberServerCode(lessonId, step.id, code, updatedAt)}
                testCases={cases} onSubmissionSuccess={score => markComplete(step.id, score)}
                reference={step.hasSolution && step.isCompleted ? <PythonReference key={step.id} stepId={step.id} /> : null} />
            </div>
          </div>
          {nav}
        </>
      ) : (
        <article key={step.id} className={`${s.reading} motion-enter`}>
          <p className={s.context}>{lesson.module.title} <span aria-hidden> / </span> {imported ? (stepikLabels[step.stepType] ?? 'Практика') + ' · ' + stepProgressText : step.title.startsWith('ДЗ · ') ? 'Домашнее задание' : quiz ? 'Практика' : 'Теория'}</p>
          {!quiz && <h2 className="sr-only" ref={title} tabIndex={-1}>{imported ? lesson.title : cleanTitle(step.title)}</h2>}
          {quiz
            ? <QuizStep key={step.id} language={lesson.language} headingRef={title} quizDataJson={step.quizData ?? ''} isCompleted={step.isCompleted}
                onCheck={async answers => {
                  const data = await saveStep(step.id, answers);
                  if (!data.quiz) throw new Error('Сервер не вернул ответы теста.');
                  return { ...data.quiz, score: data.score };
                }} />
            : imported ? <>
                <StepikMaterial html={step.content} data={imported} />
                {isInteraction && imported.interaction && <StepikExercise task={imported.interaction}
                  checkedLocally={imported.gradingOrigin === 'ilmhona'} adapted={imported.materialOrigin === 'ilmhona'}
                  survey={imported.survey}
                  onCheck={canSubmit ? async answer => Boolean((await saveStep(step.id, answer)).stepCompleted) : undefined} />}
                {isInteraction && !canSubmit && lesson.exam?.state !== 'review' && <aside className={s.importedNotice}>
                  <strong>Автопроверка в Ilmhona недоступна.</strong>
                  <p>Перейдите к следующему шагу или обратитесь к преподавателю. Зачёт по этому заданию пока не начисляется.</p>
                </aside>}
              </> : <MarkdownView content={step.content} />}
          {imported && <StudyMetrics study={study} />}
          {saveError && <p className="alert alert-danger" role="alert">{saveError}</p>}
          {lesson.historicalProgress ? <p className={s.history}>Пройденных шагов прошлой версии: {lesson.historicalProgress}.</p> : null}
          {nav}
        </article>
      )}
          </div>
        </section>
      </div>
    </div>
  );
}
