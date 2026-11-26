'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import {
  ChevronDown, Check, CheckCircle2, Code2, Copy, CornerDownRight,
  Maximize2, Minimize2, Minus, Play, Plus, RotateCcw, Send,
  Terminal, XCircle,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import s from './CodeEditor.module.css';

// Keep editor assets on the same origin; the plain editor remains available.
if (typeof window !== 'undefined') loader.config({ paths: { vs: '/monaco/vs' } });

export interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  description?: string;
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
  assignmentId?: string;
  taskIndex?: number;
  testCases?: TestCase[];
  onSubmissionSuccess?: (score: number) => void;
  className?: string;
}

type Source = { label: string; expected?: string };
type RunState = {
  source: Source;
  headline: string;
  output: string;
  detail?: string;
  stderr?: string;
  ok: boolean;
  elapsed?: number;
};
type Busy = 'run' | 'submit';
type ActiveRequest = { kind: Busy; controller: AbortController; timeout: ReturnType<typeof setTimeout> };

const STARTER = '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Ваше решение\n    return 0;\n}\n';
const text = (value: unknown) => typeof value === 'string' ? value : '';
const readJson = async (res: Response) => {
  const data: unknown = await res.json().catch(() => null);
  return data && typeof data === 'object' && !Array.isArray(data)
    ? data as Record<string, unknown>
    : null;
};

function displayComparable(value: string, language: 'cpp' | 'python') {
  const lines = value.replace(/\r\n?/g, '\n');
  return language === 'python'
    ? lines.replace(/\n$/, '')
    : lines.split('\n').map(line => line.trimEnd()).join('\n').trim();
}

function asRunState(
  data: Record<string, unknown> | null,
  response: Response,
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
      { token: 'keyword', foreground: '8A3FFC', fontStyle: 'bold' },
      { token: 'type', foreground: '0274AD' },
      { token: 'string', foreground: '1C8A5E' },
      { token: 'number', foreground: 'B45309' },
      { token: 'comment', foreground: '6B7A90', fontStyle: 'italic' },
      { token: 'preprocessor', foreground: '9A4D1F' },
      { token: 'operator', foreground: '0274AD' },
      { token: 'delimiter', foreground: '55657B' },
    ],
    colors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#102036',
      'editorLineNumber.foreground': '#5F6E84',
      'editorLineNumber.activeForeground': '#102036',
      'editor.lineHighlightBackground': '#F3F6FA',
      'editor.lineHighlightBorder': '#00000000',
      'editorCursor.foreground': '#00A8E8',
      'editor.selectionBackground': '#C7E9F8',
      'editorIndentGuide.background': '#EAEFF5',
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
      'editor.background': '#101A2A',
      'editor.foreground': '#E4EBF5',
      'editorLineNumber.foreground': '#7F8EA8',
      'editorLineNumber.activeForeground': '#E4EBF5',
      'editor.lineHighlightBackground': '#16223A',
      'editor.lineHighlightBorder': '#00000000',
      'editorCursor.foreground': '#12B0EE',
      'editor.selectionBackground': '#1E3A5F',
    },
  });
}


export default function CodeEditor({
  initialCode = '',
  starterCode,
  language = 'cpp',
  draftOwner,
  touchEditor = false,
  stepId,
  assignmentId,
  taskIndex,
  testCases = [],
  onSubmissionSuccess,
  className = '',
}: CodeEditorProps) {
  const { theme } = useTheme();
  const uid = useId();
  const template = starterCode ?? (language === 'python' ? '# Ваше решение\n' : STARTER);
  const draftKey = draftOwner && stepId ? `ilmhona-draft:${draftOwner}:${stepId}` : null;
  const [code, setCode] = useState(initialCode || template);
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
    if (draftKey) {
      try { window.localStorage.setItem(draftKey, value); } catch { /* Editing still works. */ }
    }
  };

  const [copyState, setCopyState] = useState<'none' | 'copied' | 'failed'>('none');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const plainRef = useRef<HTMLTextAreaElement>(null);
  const fullscreenButton = useRef<HTMLButtonElement>(null);
  const consolePanel = useRef<HTMLElement>(null);
  const [plainEditor, setPlainEditor] = useState(false);
  const [monacoReady, setMonacoReady] = useState(false);
  const [fontSize, setFontSize] = useState(14);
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
  const [runSource, setRunSource] = useState<Source | null>(null);
  const [runResult, setRunResult] = useState<RunState | null>(null);
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [submitCompiler, setSubmitCompiler] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [scoreAchieved, setScoreAchieved] = useState<number | null>(null);
  const [testCounts, setTestCounts] = useState<{ passed: number; total: number } | null>(null);
  const [resultsOpen, setResultsOpen] = useState(true);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
    return () => {
      if (active.current) {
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
      requestAnimationFrame(() => fullscreenButton.current?.focus());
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
    const runTimeoutMs = language === 'python' ? 32_000 : 25_000;
    const timeout = setTimeout(() => controller.abort(), kind === 'run' ? runTimeoutMs : 75_000);
    const request = { kind, controller, timeout };
    active.current = request;
    setBusy(kind);
    return request;
  };
  const finish = (request: ActiveRequest) => {
    if (active.current !== request) return;
    clearTimeout(request.timeout);
    active.current = null;
    setBusy(null);
  };

  const clearRun = () => {
    const request = active.current;
    if (request?.kind === 'run') { request.controller.abort(); finish(request); }
    setRunSource(null);
    setRunResult(null);
  };

  const handleRun = async (reveal = false) => {
    const request = start('run');
    if (!request) return;
    const source: Source = usingSample
      ? { label: `Пример ${sampleIdx + 1}`, expected: currentSample.expectedOutput }
      : { label: 'Свой ввод' };
    setRunSource(source);
    setRunResult(null);
    try {
      const res = await fetch('/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, input: stdin, language }),
        signal: request.controller.signal,
      });
      const data = await readJson(res);
      if (active.current === request) setRunResult(asRunState(data, res, source, language));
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
      if (active.current === request && reveal && touchEditor) {
        requestAnimationFrame(() => consolePanel.current?.scrollIntoView({ block: 'nearest' }));
      }
      finish(request);
    }
  };
  runRef.current = () => { void handleRun(); };

  const handleSubmit = async () => {
    const request = start('submit');
    if (!request) return;
    setSubmitStatus(null);
    setSubmitCompiler(null);
    setTestResults([]);
    setTestCounts(null);
    setScoreAchieved(null);
    setResultsOpen(true);
    try {
      const res = await fetch('/api/code/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, stepId, assignmentId, taskIndex }),
        signal: request.controller.signal,
      });
      const data = await readJson(res);
      if (active.current !== request) return;
      if (!res.ok || !data || !text(data.status)) {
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
      if (status === 'ACCEPTED') onSubmissionSuccess?.(score ?? 10);
    } catch {
      if (active.current !== request) return;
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

  const matches = runResult?.ok && runResult.source.expected !== undefined
    ? displayComparable(runResult.output, language) === displayComparable(runResult.source.expected, language)
    : null;
  const shortcut = `${isMac ? '⌘' : 'Ctrl'}+Enter`;

  return (
    <div className={`${s.editor} ${fullscreen ? s.fullscreen : ''} ${className}`}
      aria-label="Рабочая область кода"
      onKeyDown={event => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.repeat) {
          event.preventDefault();
          runRef.current();
        }
      }}
    >
      <div className={s.toolbar}>
        <div className={s.file}>
          <Code2 size={17} aria-hidden />
          <b>{language === 'python' ? 'main.py' : 'main.cpp'}</b>
          <span>{language === 'python' ? 'Python 3.11' : 'C++17'}</span>
        </div>
        <div className={s.tools} role="group" aria-label="Настройки редактора">
          <button type="button" onClick={handleCopy} className={s.iconAction} title="Копировать код" aria-label="Копировать код">
            {copyState === 'copied' ? <Check size={17} /> : <Copy size={17} />}
          </button>
          <button type="button" className={s.iconAction} title="Вернуть шаблон" aria-label="Вернуть начальный шаблон кода"
            onClick={() => { if (window.confirm('Вернуть начальный шаблон кода?')) updateCode(template); }}>
            <RotateCcw size={17} />
          </button>
          {!touchEditor && usePlain && <button type="button" className={s.smallAction} onClick={() => {
            setMonacoReady(false);
            setPlainEditor(false);
          }}>Подсветка</button>}
          {!usePlain && <span className={s.zoom} role="group" aria-label="Размер шрифта редактора">
            <button type="button" onClick={() => setFontSize(f => Math.max(12, f - 1))} aria-label="Уменьшить шрифт"><Minus size={14} /></button>
            <span aria-live="polite">{fontSize}</span>
            <button type="button" onClick={() => setFontSize(f => Math.min(22, f + 1))} aria-label="Увеличить шрифт"><Plus size={14} /></button>
          </span>}
          <button ref={fullscreenButton} type="button" className={s.iconAction} onClick={() => setFullscreen(f => !f)}
            aria-pressed={fullscreen} title={fullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
            aria-label={fullscreen ? 'Выйти из полноэкранного режима' : 'Развернуть редактор на весь экран'}>
            {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>

      <div className={s.actions}>
        <span className={s.actionNote} aria-live="polite">
          {copyState === 'copied' ? 'Код скопирован' : copyState === 'failed' ? 'Не удалось скопировать код' : 'Редактор кода'}
        </span>
        <div className={s.actionButtons}>
          <button type="button" onClick={() => { void handleRun(true); }} disabled={Boolean(busy) || !draftReady}
            className={`btn ${s.runBtn}`} title={`Запустить (${shortcut})`}>
            <Play size={16} aria-hidden /> {busy === 'run' ? 'Запускаем…' : 'Запустить'}
            <kbd aria-hidden>{shortcut}</kbd>
          </button>
          <button type="button" onClick={handleSubmit} disabled={Boolean(busy) || !draftReady}
            className="btn btn-primary" title="Проверить решение на всех тестах">
            <Send size={16} aria-hidden /> {busy === 'submit' ? 'Проверяем…' : 'Проверить'}
          </button>
        </div>
      </div>

      <div className={s.editorBody}>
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

      <div className={s.panelGrid}>
        <section className={s.panel} aria-labelledby={`${uid}-input-title`}>
          <div className={s.panelHead}><h3 id={`${uid}-input-title`}>Ввод</h3><code>stdin</code></div>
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
              <>
                <pre className={s.ioText}>{currentSample.input || <span>Без входных данных</span>}</pre>
                <details className={s.expected}>
                  <summary>Ожидаемый вывод</summary>
                  <pre className={s.ioText}>{currentSample.expectedOutput || <span>Пустая строка</span>}</pre>
                </details>
              </>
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

        <section ref={consolePanel} className={s.panel} aria-labelledby={`${uid}-console-title`}>
          <div className={s.panelHead}>
            <h3 id={`${uid}-console-title`}><Terminal size={16} aria-hidden /> Консоль</h3>
            {runResult && busy !== 'run' && <button type="button" className={s.clear} onClick={clearRun}>Очистить</button>}
          </div>
          <div className={s.panelBody} aria-busy={busy === 'run'}>
            <div className={s.runStatus} role="status" aria-live="polite" aria-atomic="true">
              {busy === 'run' ? <span>Запускаем… {runSource?.label}</span>
                : runResult ? (
                  <>
                    <b data-tone={runResult.ok ? 'normal' : 'error'}>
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
                {(runResult.ok || runResult.output !== '') && <div className={s.consoleBlock}>
                  <span>Вывод · stdout</span>
                  <pre className={s.ioText}>{runResult.output || <span>Программа ничего не вывела.</span>}</pre>
                </div>}
                {runResult.detail && <div className={s.consoleBlock}>
                  <span>Подробности</span><pre className={s.diagnostic}>{runResult.detail}</pre>
                </div>}
                {runResult.stderr && <div className={s.consoleBlock}>
                  <span>Сообщения · stderr</span><pre className={s.diagnostic}>{runResult.stderr}</pre>
                </div>}
              </>
            )}
          </div>
        </section>
      </div>

      {(busy === 'submit' || submitStatus !== null) && <section className={s.results}>
        <button type="button" className={s.resultsHead} aria-expanded={resultsOpen}
          aria-controls={`${uid}-submission`} onClick={() => setResultsOpen(value => !value)}>
          <ChevronDown size={16} aria-hidden />
          <span>Проверка на тестах</span>
          <span className={s.resultTag} role="status" aria-live="polite">
            {busy === 'submit' ? 'Идёт проверка…' : submitStatus === 'ACCEPTED'
              ? `Принято${scoreAchieved !== null ? ` · +${scoreAchieved}` : ''}`
              : submitStatus === 'NETWORK_ERROR' ? 'Проверка недоступна' : 'Не пройдено'}
            {testCounts && ` · ${testCounts.passed}/${testCounts.total}`}
          </span>
        </button>
        <div id={`${uid}-submission`} className={s.resultBody} hidden={!resultsOpen}>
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
      </section>}
    </div>
  );
}
