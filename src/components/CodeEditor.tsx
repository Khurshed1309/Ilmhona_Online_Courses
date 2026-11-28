'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import {
  ChevronDown, ChevronUp, CheckCircle2, Copy, CornerDownRight,
  Maximize2, Minimize2, Minus, MoreHorizontal, Play, Plus, RotateCcw, XCircle,
} from 'lucide-react';
import { useStudyPreference } from '@/lib/study-preferences';
import { matchesPythonOutput } from '@/lib/python-output.cjs';
import { executionLabels, executionStreamType, type ExecutionEvent } from '@/lib/execution-events';
import { useTheme } from '@/components/ThemeProvider';
import { useDismissibleDetails } from './useDismissibleDetails';
import ResizeHandle from './ResizeHandle';
import s from './CodeEditor.module.css';

// Keep editor assets on the same origin; the plain editor remains available.
if (typeof window !== 'undefined') loader.config({ paths: { vs: '/monaco/vs' } });

const isEditorFontSize = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 12 && value <= 22;

export interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  description?: string;
  origin?: string;
  numericAbsoluteTolerance?: number;
  numericRelativeTolerance?: number;
  unorderedLines?: boolean;
  ignoreFinalSpace?: boolean;
  ignoreEmptyArtifact?: boolean;
}

export interface TestResult {
  testIndex: number;
  passed: boolean;
  input: string;
  expected: string;
  actual: string;
  isHidden: boolean;
  error?: string;
  executionTimeMs: number;
}

interface CodeEditorProps {
  initialCode?: string;
  starterCode?: string;
  stepId?: string;
  language?: 'cpp' | 'python';
  draftOwner?: string;
  touchEditor?: boolean;
  mobileResult?: boolean;
  onShowResults?: () => void;
  reference?: ReactNode;
  assignmentId?: string;
  taskIndex?: number;
  testCases?: TestCase[];
  canSubmit?: boolean;
  inlineIO?: boolean;
  onSubmissionSuccess?: (score: number) => void;
  onDraftChange?: (code: string) => void;
  className?: string;
}

type Source = { label: string; sample?: TestCase };
type RunState = {
  source: Source;
  headline: string;
  output: string;
  detail?: string;
  stderr?: string;
  ok: boolean;
  elapsed?: number;
};
type Panel = 'input' | 'console' | 'tests';
const PANELS: { id: Panel; label: string }[] = [
  { id: 'input', label: 'Ввод' },
  { id: 'console', label: 'Консоль' },
  { id: 'tests', label: 'Результаты тестов' },
];
type Busy = 'run' | 'submit';
type ActiveRequest = { started: number; kind: Busy; controller: AbortController; timeout: ReturnType<typeof setTimeout> };

const STARTER = '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Ваше решение\n    return 0;\n}\n';
const text = (value: unknown) => typeof value === 'string' ? value : '';
const asRecord = (data: unknown): Record<string, unknown> | null =>
  data && typeof data === 'object' && !Array.isArray(data) ? data as Record<string, unknown> : null;

async function readExecution(res: Response, onProgress: (event: ExecutionEvent) => void) {
  if (!res.headers.get('content-type')?.includes(executionStreamType) || !res.body) {
    return { ok: res.ok, data: asRecord(await res.json().catch(() => null)) };
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return { ok: false, data: null };
      buffer += value;
      const records = buffer.split('\n');
      buffer = records.pop() ?? '';
      for (const line of records) {
        const message = JSON.parse(line);
        if (message.type === 'progress' && Object.hasOwn(executionLabels, message.stage)) {
          onProgress({ stage: message.stage, total: message.total, completed: message.completed });
        } else if (message.type === 'result') {
          return { ok: message.status >= 200 && message.status < 300, data: asRecord(message.data) };
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

function displayComparable(value: string, language: 'cpp' | 'python') {
  const lines = value.replace(/\r\n?/g, '\n');
  return language === 'python'
    ? lines.replace(/\n$/, '')
    : lines.split('\n').map(line => line.trimEnd()).join('\n').trim();
}

function asRunState(
  data: Record<string, unknown> | null,
  response: { ok: boolean },
  source: Source,
  language: 'python' | 'cpp',
): RunState {
  const output = text(data?.output);
  const error = text(data?.error);
  const stderr = text(data?.stderr);
  const compiler = text(data?.compilerOutput);
  const elapsed = typeof data?.executionTimeMs === 'number' && Number.isFinite(data.executionTimeMs)
    ? data.executionTimeMs : undefined;
  const base = { source, output, elapsed };
  if (!response.ok || !data) {
    return { ...base, ok: false, headline: 'Запуск недоступен', detail: error || 'Сервер не вернул результат. Попробуйте ещё раз.', stderr: stderr || undefined };
  }
  if (data.status === 'SUCCESS') {
    if (language === 'python' && (typeof data.output !== 'string' || typeof data.stderr !== 'string')) {
      return { ...base, ok: false, headline: 'Ошибка получения вывода', detail: 'Сервер вернул неполный результат. Запустите код ещё раз.', stderr: stderr || undefined };
    }
    return {
      ...base,
      ok: true,
      headline: language === 'python' && output === '' && stderr === '' ? 'Выполнено без вывода' : 'Выполнено',
      stderr: stderr || undefined,
    };
  }
  const headline = data.status === 'COMPILATION_ERROR'
    ? 'Ошибка в коде'
    : data.status === 'TIME_LIMIT_EXCEEDED'
      ? 'Превышено время выполнения'
      : data.status === 'RUNTIME_ERROR'
        ? 'Ошибка выполнения'
        : 'Неизвестный результат запуска';
  // Older runners include diagnostics in compilerOutput/error. Avoid printing them twice.
  const detail = compiler || error;
  return {
    ...base, ok: false, headline,
    detail: detail && detail.trimEnd() !== stderr.trimEnd() ? detail : undefined,
    stderr: stderr || undefined,
  };
}
// Темы Monaco под палитру платформы; регистрируются один раз и переиспользуются на странице проверки
export function defineIlmhonaThemes(monaco: any) {
  monaco.editor.defineTheme('ilmhona-light', {
    base: 'vs',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '673AB7' },
      { token: 'type', foreground: '0274AD' },
      { token: 'string', foreground: '137454' },
      { token: 'number', foreground: 'B45309' },
      { token: 'comment', foreground: '6B7A90', fontStyle: 'italic' },
      { token: 'preprocessor', foreground: '9A4D1F' },
      { token: 'operator', foreground: '0274AD' },
      { token: 'delimiter', foreground: '55657B' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#24272B',
      'editorLineNumber.foreground': '#666B72',
      'editorLineNumber.activeForeground': '#24272B',
      'editor.lineHighlightBackground': '#F4F5F7',
      'editor.lineHighlightBorder': '#00000000',
      'editorCursor.foreground': '#0967A4',
      'editor.selectionBackground': '#C7E9F8',
      'editorIndentGuide.background1': '#E9EAED',
    },
  });

  monaco.editor.defineTheme('ilmhona-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'C792EA' },
      { token: 'type', foreground: '7DD3FC' },
      { token: 'string', foreground: 'A7E8A0' },
      { token: 'number', foreground: 'FFC77D' },
      { token: 'comment', foreground: '8C9BB3', fontStyle: 'italic' },
      { token: 'preprocessor', foreground: '89DDFF' },
    ],
    colors: {
      'editor.background': '#1B1E22',
      'editor.foreground': '#ECEEF0',
      'editorLineNumber.foreground': '#A3AAB2',
      'editorLineNumber.activeForeground': '#ECEEF0',
      'editor.lineHighlightBackground': '#252A32',
      'editor.lineHighlightBorder': '#00000000',
      'editorCursor.foreground': '#75BFF0',
      'editor.selectionBackground': '#2B4860',
    },
  });
}


export default function CodeEditor({
  initialCode,
  starterCode,
  language = 'cpp',
  draftOwner,
  touchEditor = false,
  mobileResult = false,
  onShowResults,
  reference,
  stepId,
  assignmentId,
  taskIndex,
  testCases = [],
  canSubmit = true,
  inlineIO = false,
  onSubmissionSuccess,
  onDraftChange,
  className = '',
}: CodeEditorProps) {
  const { theme } = useTheme();
  const uid = useId();
  const template = starterCode ?? (language === 'python' ? '# Ваше решение\n' : STARTER);
  const draftKey = draftOwner && stepId ? `ilmhona-draft:${draftOwner}:${stepId}` : null;
  const [code, setCode] = useState(initialCode ?? template);
  const [draftReady, setDraftReady] = useState(!draftKey);
  const draftReadyRef = useRef(!draftKey);

  useEffect(() => {
    if (!draftKey) return;
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (saved !== null) setCode(saved);
    } catch { /* Private browsing can disable local storage. */ }
    draftReadyRef.current = true;
    setDraftReady(true);
  }, [draftKey]);

  const updateCode = (value: string) => {
    if (!draftReadyRef.current) return;
    setCode(value);
    onDraftChange?.(value);
    if (draftKey) {
      try { window.localStorage.setItem(draftKey, value); } catch { /* Editing still works. */ }
    }
  };

  const [copyState, setCopyState] = useState<'none' | 'copied' | 'failed'>('none');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const plainRef = useRef<HTMLTextAreaElement>(null);
  const settings = useDismissibleDetails();
  const mounted = useRef(false);
  const workspace = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel>('console');
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelHeight, setPanelHeight] = useState(32);
  const [plainEditor, setPlainEditor] = useState(false);
  const [monacoReady, setMonacoReady] = useState(false);
  const [fontSize, setFontSize] = useStudyPreference('editor-font-size', 14, isEditorFontSize);
  const [fullscreen, setFullscreen] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const usePlain = touchEditor || plainEditor;
  const monacoTheme = theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark';

  const sampleCases = testCases.filter(tc => !tc.isHidden);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [inputMode, setInputMode] = useState<'sample' | 'custom'>(sampleCases.length ? 'sample' : 'custom');
  const [customInput, setCustomInput] = useState('');
  const currentSample = sampleCases[sampleIdx];
  const usingSample = inputMode === 'sample' && Boolean(currentSample);
  const stdin = usingSample ? currentSample.input : customInput;

  const active = useRef<ActiveRequest | null>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [stage, setStage] = useState<ExecutionEvent | null>(null);
  const [waitingSeconds, setWaitingSeconds] = useState(0);
  useEffect(() => {
    const request = active.current;
    if (!busy || !request) return;
    const timer = setInterval(() => setWaitingSeconds(Math.floor((performance.now() - request.started) / 1000)), 250);
    return () => clearInterval(timer);
  }, [busy]);
  const [runSource, setRunSource] = useState<Source | null>(null);
  const [runResult, setRunResult] = useState<RunState | null>(null);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [submitCompiler, setSubmitCompiler] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [scoreAchieved, setScoreAchieved] = useState<number | null>(null);
  const [testCounts, setTestCounts] = useState<{ passed: number; total: number } | null>(null);


  useEffect(() => {
    mounted.current = true;
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
    return () => {
      mounted.current = false;
      if (active.current?.kind === 'run') {
        clearTimeout(active.current.timeout);
        active.current.controller.abort();
        active.current = null;
      }
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  useEffect(() => {
    if (usePlain || monacoReady) return;
    const timer = window.setTimeout(() => setPlainEditor(true), 6500);
    return () => window.clearTimeout(timer);
  }, [monacoReady, usePlain]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setFullscreen(false);
      requestAnimationFrame(() => settings.current?.querySelector('summary')?.focus());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen]);

  const runRef = useRef<() => void>(() => {});
  const handleEditorDidMount: OnMount = (editor, monaco) => {
    setMonacoReady(true);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  };

  const start = (kind: Busy) => {
    if (active.current || !draftReadyRef.current) return null;
    const controller = new AbortController();
    // The client budget covers admission, the bounded server job and transport.
    const timeout = setTimeout(() => controller.abort(), kind === 'run' ? 84_000 : 95_000);
    const request = { kind, controller, timeout, started: performance.now() };
    active.current = request;
    setStage(null);
    setWaitingSeconds(0);
    setBusy(kind);
    return request;
  };
  const finish = (request: ActiveRequest) => {
    if (active.current !== request) return;
    clearTimeout(request.timeout);
    active.current = null;
    if (mounted.current) setBusy(null);
  };

  const clearRun = () => {
    const request = active.current;
    if (request?.kind === 'run') { request.controller.abort(); finish(request); }
    setRunSource(null);
    setRunResult(null);
  };

  function showPanel(target: Panel, focus = false) {
    setPanel(target);
    setPanelOpen(true);
    if (touchEditor) {
      if (focus && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      onShowResults?.();
    }
  }

  const handleRun = async () => {
    const request = start('run');
    if (!request) return;
    showPanel('console', true);
    const source: Source = usingSample
      ? { label: `Пример ${sampleIdx + 1}`, sample: currentSample }
      : { label: 'Свой ввод' };
    setRunSource(source);
    setRunResult(null);
    try {
      const res = await fetch('/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: executionStreamType },
        body: JSON.stringify({ code, input: stdin, language }),
        signal: request.controller.signal,
      });
      const response = await readExecution(res, event => {
        if (active.current === request && mounted.current) setStage(event);
      });
      if (active.current === request) setRunResult(asRunState(response.data, response, source, language));
    } catch {
      if (active.current === request) {
        const timedOut = request.controller.signal.aborted;
        setRunResult({
          source, ok: false, output: '',
          headline: timedOut ? 'Сервер не ответил вовремя' : 'Ошибка соединения',
          detail: timedOut ? 'Попробуйте запустить код ещё раз.' : 'Проверьте интернет и запустите код снова.',
        });
      }
    } finally {
      finish(request);
    }
  };
  runRef.current = () => { void handleRun(); };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const request = start('submit');
    if (!request) return;
    setSubmitStatus(null);
    setSubmitCompiler(null);
    setTestResults([]);
    setTestCounts(null);
    setScoreAchieved(null);
    showPanel('tests', true);
    try {
      const res = await fetch('/api/code/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: executionStreamType },
        body: JSON.stringify({ code, stepId, assignmentId, taskIndex }),
        signal: request.controller.signal,
      });
      const { ok, data } = await readExecution(res, event => {
        if (active.current === request && mounted.current) setStage(event);
      });
      if (active.current !== request) return;
      if (ok && data?.status === 'ACCEPTED') onSubmissionSuccess?.(typeof data.score === 'number' ? data.score : 10);
      if (!mounted.current) return;
      if (!ok || !data || !text(data.status)) {
        setSubmitStatus('NETWORK_ERROR');
        setSubmitCompiler(text(data?.error) || 'Сервер не вернул результат проверки.');
        return;
      }
      const status = text(data.status);
      const score = typeof data.score === 'number' ? data.score : null;
      setSubmitStatus(status);
      setSubmitCompiler(text(data.compilerOutput) || text(data.error) || null);
      setTestResults(Array.isArray(data.testResults) ? data.testResults as TestResult[] : []);
      setScoreAchieved(score);
      if (typeof data.passedTests === 'number' && typeof data.totalTests === 'number') {
        setTestCounts({ passed: data.passedTests, total: data.totalTests });
      }
    } catch {
      if (active.current !== request || !mounted.current) return;
      setSubmitStatus('NETWORK_ERROR');
      setSubmitCompiler(request.controller.signal.aborted
        ? 'Сервер не ответил вовремя. Проверьте решение позже.'
        : 'Не удалось проверить решение. Проверьте подключение.');
    } finally {
      finish(request);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyState('none'), 2000);
  };

  const indentCode = () => {
    const field = plainRef.current;
    if (!field) return;
    const { selectionStart: from, selectionEnd: to } = field;
    updateCode(code.slice(0, from) + '    ' + code.slice(from));
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(from + 4, to + 4);
    });
  };

  const sample = runResult?.source.sample;
  const matches = runResult?.ok && sample
    ? language === 'python'
      ? matchesPythonOutput(runResult.output, sample.expectedOutput, sample.numericAbsoluteTolerance,
          sample.unorderedLines, sample.ignoreFinalSpace, sample.ignoreEmptyArtifact, sample.numericRelativeTolerance)
      : displayComparable(runResult.output, language) === displayComparable(sample.expectedOutput, language)
    : null;
  const stageLabel = stage ? executionLabels[stage.stage] : 'Соединяемся с сервером';
  const testCounter = stage?.total && typeof stage.completed === 'number' ? ` · ${stage.completed}/${stage.total}` : '';
  const elapsedStatus = <><span>{stageLabel}{testCounter}</span><span aria-hidden> · {waitingSeconds} с</span></>;
  const shortcut = `${isMac ? '⌘' : 'Ctrl'}+Enter`;

  const visiblePanel = inlineIO || (touchEditor ? mobileResult : panelOpen);
  const closeSettings = () => { if (settings.current) settings.current.open = false; };

  const actions = <>
        <button type="button" onClick={() => void handleRun()} disabled={Boolean(busy) || !draftReady}
          className="btn btn-secondary btn-sm" title={`Запустить (${shortcut})`}
          aria-keyshortcuts="Control+Enter Meta+Enter">
          {busy === 'run' ? <span className="button-spinner" aria-hidden /> : <Play size={15} aria-hidden />} {busy === 'run' ? 'Запуск…' : 'Запустить'}
        </button>
        <button type="button" onClick={handleSubmit} disabled={!canSubmit || Boolean(busy) || !draftReady}
          title={!canSubmit ? 'Автопроверка пока недоступна' : undefined}
          className="btn btn-primary btn-sm">
          {busy === 'submit' && <span className="button-spinner" aria-hidden />}{busy === 'submit' ? 'Проверка…' : 'Проверить'}
        </button>
  </>;

  return (
    <div ref={workspace} className={`${s.editor} ${fullscreen ? s.fullscreen : ''} ${inlineIO && !fullscreen ? s.inlineIO : ''} ${className}`}
      style={{ '--panel-height': panelHeight + '%' } as CSSProperties}
      aria-label="Рабочая область кода"
      onKeyDown={event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.repeat) {
          event.preventDefault();
          runRef.current();
        }
      }}
    >
      <div className={s.toolbar}>
        <span className={s.file}>{language === 'python' ? 'main.py' : 'main.cpp'}</span>
        {(!inlineIO || fullscreen) && actions}
        <details ref={settings} className={`${s.settings} motion-popover`}>
          <summary className="icon-btn" aria-label="Настройки редактора"><MoreHorizontal size={18} /></summary>
          <div className={s.menu}>
            <button type="button" onClick={() => { void handleCopy(); closeSettings(); }}><Copy size={15} /> Копировать код</button>
            <button type="button" onClick={() => { closeSettings(); if (window.confirm('Вернуть начальный шаблон кода?')) updateCode(template); }}>
              <RotateCcw size={15} /> Вернуть шаблон
            </button>
            <button type="button" onClick={() => { closeSettings(); showPanel('input'); }}>Входные данные</button>
            {!touchEditor && <button type="button" onClick={() => { closeSettings(); setFullscreen(value => !value); }}>
              {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />} {fullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
            </button>}
            {!touchEditor && <button type="button" onClick={() => {
              closeSettings();
              setMonacoReady(false);
              setPlainEditor(value => !value);
            }}>{usePlain ? 'Включить Monaco' : 'Текстовый редактор'}</button>}
            <div className={s.zoom} role="group" aria-label="Размер шрифта редактора">
              <button type="button" onClick={() => setFontSize(Math.max(touchEditor ? 16 : 12, fontSize - 1))}
                aria-label="Уменьшить шрифт"><Minus size={14} /></button>
              <span aria-live="polite">{touchEditor ? Math.max(16, fontSize) : fontSize} px</span>
              <button type="button" onClick={() => setFontSize(Math.min(22, Math.max(touchEditor ? 16 : 12, fontSize) + 1))}
                aria-label="Увеличить шрифт"><Plus size={14} /></button>
            </div>
          </div>
        </details>
        {copyState !== 'none' && <span className={s.feedback} role="status">
          {copyState === 'copied' ? 'Код скопирован' : 'Не удалось скопировать код'}
        </span>}
      </div>

      <div className={s.editorBody} hidden={!inlineIO && touchEditor && mobileResult}>
        {usePlain ? (
          <>
            <div className={s.plainActions}>
              <button type="button" className={s.smallAction}
                onPointerDown={event => event.preventDefault()} onClick={indentCode}>
                <CornerDownRight size={15} aria-hidden /> Отступ
              </button>
              {!touchEditor && <span>Текстовый режим</span>}
            </div>
            <textarea ref={plainRef} aria-label="Код программы" className={s.touchCode}
              spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off"
              style={{ fontSize: touchEditor ? Math.max(16, fontSize) : fontSize }}
              disabled={!draftReady} value={code} onChange={event => updateCode(event.target.value)} />
          </>
        ) : (
          <Editor height="100%" language={language} theme={monacoTheme} value={code}
            onChange={value => updateCode(value ?? '')} beforeMount={defineIlmhonaThemes} onMount={handleEditorDidMount}
            loading={<div className={s.loading}>
              <span className="spinner" aria-hidden />
              <button type="button" className={s.smallAction} onClick={() => setPlainEditor(true)}>Открыть текстовый редактор</button>
            </div>}
            options={{
              ariaLabel: 'Код программы', fontSize,
              fontFamily: '"JetBrains Mono Variable", "Fira Code", Consolas, monospace',
              fontLigatures: true, minimap: { enabled: false }, scrollBeyondLastLine: false,
              automaticLayout: true, tabSize: 4, insertSpaces: true, lineNumbers: 'on',
              renderLineHighlight: 'line', padding: { top: 14, bottom: 14 }, wordWrap: 'off',
              glyphMargin: false, folding: true, smoothScrolling: true, readOnly: !draftReady,
            }} />
        )}
      </div>

      {touchEditor && !inlineIO && !mobileResult && <button type="button" className={s.mobileInput}
        onClick={() => showPanel('input')}>Ввод <span>{usingSample ? `Пример ${sampleIdx + 1}` : 'Свой ввод'}</span></button>}
      {!touchEditor && panelOpen && <ResizeHandle orientation="horizontal" label="Высота нижней панели"
        className={s.divider} value={panelHeight} min={22} max={68} onChange={setPanelHeight}
        onReset={() => setPanelHeight(32)} valueAt={(_x, y) => {
          const box = workspace.current?.getBoundingClientRect();
          return box ? (box.bottom - y) / box.height * 100 : panelHeight;
        }} />}
      <div hidden={!inlineIO && touchEditor && !mobileResult}
        className={`${s.bottom} ${visiblePanel ? s.expanded : ''}`}>
        <div className={s.tabs}>
          <div role="group" aria-label="Нижняя панель">
            {PANELS.map(({ id, label }) => <button key={id} type="button" aria-pressed={visiblePanel && panel === id}
              onClick={() => showPanel(id)}>{label}</button>)}
          </div>
          {!touchEditor && <button type="button" className="icon-btn" aria-expanded={panelOpen}
            aria-label={panelOpen ? 'Свернуть нижнюю панель' : 'Развернуть нижнюю панель'}
            onClick={() => setPanelOpen(value => !value)}>
            {panelOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>}
        </div>
        <div className={s.panelScroll} hidden={!visiblePanel}>
        <section className={s.panel} aria-label="Ввод" hidden={!inlineIO && panel !== 'input'}>
          <div className={s.panelBody}>
            {sampleCases.length > 0 && <div className={s.inputChoice}>
              <label htmlFor={`${uid}-input-mode`}>Данные для запуска</label>
              <select id={`${uid}-input-mode`} value={usingSample ? String(sampleIdx) : 'custom'} onChange={event => {
                const value = event.target.value;
                clearRun();
                if (value === 'custom') setInputMode('custom');
                else { setSampleIdx(Number(value)); setInputMode('sample'); }
              }}>
                {sampleCases.map((sample, index) => <option key={index} value={index}>
                  Пример {index + 1}{sample.description ? ` · ${sample.description}` : ''}
                </option>)}
                <option value="custom">Свой ввод</option>
              </select>
            </div>}
            {usingSample ? (
              <pre className={s.ioText}>{currentSample.input || <span>Без входных данных</span>}</pre>
            ) : (
              <>
                <textarea className={s.stdin} aria-label="Свои входные данные" value={customInput}
                  aria-describedby={language === 'python' ? `${uid}-input-hint` : undefined}
                  onChange={event => setCustomInput(event.target.value)}
                  spellCheck={false} autoCapitalize="off" autoCorrect="off"
                  placeholder="Введите данные по одной строке" rows={3} />
                {language === 'python' && (
                  <p id={`${uid}-input-hint`} className={s.inputHint}>
                    Чтобы передать пустую строку, нажмите Enter один раз. Если ввод не нужен, оставьте поле пустым.
                  </p>
                )}
              </>
            )}
          </div>
        </section>

        <section className={s.panel} aria-label="Консоль" hidden={!inlineIO && panel !== 'console'}>
          <div className={s.panelHead}>
            {runResult && busy !== 'run' && <button type="button" className={s.clear} onClick={clearRun}>Очистить</button>}
          </div>
          <div className={s.panelBody} aria-busy={busy === 'run'}>
            <div className={s.runStatus} role="status" aria-live="polite" aria-atomic="true">
              {busy === 'run' ? elapsedStatus
                : runResult ? (
                  <>
                    <b className="motion-enter" data-tone={runResult.ok ? 'normal' : 'error'}>
                      {runResult.ok ? <CheckCircle2 size={15} aria-hidden /> : <XCircle size={15} aria-hidden />}
                      {runResult.headline}
                    </b>
                    <span>{runResult.source.label}{runResult.elapsed !== undefined && ` · ${runResult.elapsed} мс`}</span>
                    {matches !== null && (
                      <span data-tone={matches ? 'normal' : 'error'}>
                        {matches ? 'Вывод совпадает с примером' : 'Вывод отличается от примера'}
                      </span>
                    )}
                  </>
                ) : <span>Запустите код, чтобы увидеть вывод и ошибки.</span>}
            </div>
            {runResult && (
              <>
                {(runResult.ok || runResult.output !== '') && <div className={`${s.consoleBlock} motion-enter`}>
                  <span>Вывод · stdout</span>
                  <pre className={s.ioText}>{runResult.output || <span>Программа ничего не вывела.</span>}</pre>
                  {/^\n+$/.test(runResult.output) && <small>Пустых строк: {runResult.output.length}</small>}
                </div>}
                {runResult.detail && <div className={`${s.consoleBlock} motion-enter`}>
                  <span>Подробности</span><pre className={s.diagnostic}>{runResult.detail}</pre>
                </div>}
                {runResult.stderr && <div className={`${s.consoleBlock} motion-enter`}>
                  <span>Сообщения · stderr</span><pre className={s.diagnostic}>{runResult.stderr}</pre>
                </div>}
              </>
            )}
          </div>
        </section>
      <section className={s.results} aria-label="Результаты тестов" hidden={panel !== 'tests'}>
        <div className={s.resultsHead} data-accepted={submitStatus === 'ACCEPTED' || undefined}
          data-rejected={Boolean(submitStatus && submitStatus !== 'ACCEPTED') || undefined}>
          <span role="status" aria-live="polite">
            {submitStatus === 'ACCEPTED' && <CheckCircle2 size={17} aria-hidden />}
            {busy === 'submit' ? elapsedStatus : submitStatus === 'ACCEPTED'
              ? `Принято${scoreAchieved !== null ? ` · +${scoreAchieved}` : ''}`
              : submitStatus === 'NETWORK_ERROR' ? 'Проверка недоступна'
                : submitStatus ? 'Не пройдено' : 'Отправьте код, чтобы проверить решение.'}
            {testCounts && ` · ${testCounts.passed}/${testCounts.total}`}
          </span>
        </div>
        <div className={s.resultBody}>
          {submitCompiler && <pre className={s.diagnostic}>{submitCompiler}</pre>}
          {testResults.map(test => <div key={test.testIndex} className={s.test}>
            <div className={s.testHead}>
              {test.passed ? <CheckCircle2 size={15} aria-hidden /> : <XCircle size={15} aria-hidden />}
              <b>Тест {test.testIndex}{test.isHidden && ' · скрытый'}</b>
              <span>{test.passed ? 'Пройден' : 'Не пройден'} · {test.executionTimeMs} мс</span>
            </div>
            {!test.isHidden && !test.passed && <div className={s.testGrid}>
              <div><span>Ввод</span><pre>{test.input || '(пусто)'}</pre></div>
              <div><span>Ожидалось</span><pre>{test.expected || '(пусто)'}</pre></div>
              <div><span>Получено</span><pre>{test.actual || test.error || '(пусто)'}</pre></div>
            </div>}
          </div>)}
        </div>
        {reference}
      </section>
      {inlineIO && !fullscreen && <div className={s.inlineActions}>{actions}</div>}
      </div>
      </div>
    </div>
  );
}
