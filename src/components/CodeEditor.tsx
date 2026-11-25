'use client';

import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play, Send, RotateCcw, CheckCircle2, XCircle, AlertTriangle,
  Copy, Check, Maximize2, Minimize2, Minus, Plus, ChevronDown, ChevronUp,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import s from './CodeEditor.module.css';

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

interface RunResult {
  output: string | null;
  error: string | null;
  compilerError: string | null;
  timeMs: number | null;
  expected: string;
}

const STARTER = '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Ваше решение\n    return 0;\n}\n';

const normalize = (text: string) => text.replace(/\r\n/g, '\n').replace(/\s+$/, '');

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

// Построчное сравнение вывода с ожидаемым: совпавшие строки зелёные, отличающиеся красные
function DiffOutput({ actual, expected }: { actual: string; expected: string }) {
  if (normalize(actual) === '') {
    return <pre className={`${s.boxText} ${s.lineBad}`}>(программа ничего не вывела)</pre>;
  }
  const got = normalize(actual).split('\n');
  const want = normalize(expected).split('\n');
  return (
    <pre className={s.boxText}>
      {got.map((line, i) => (
        <span key={i} className={line === want[i] ? s.lineOk : s.lineBad}>
          {line === '' ? ' ' : line}
          {'\n'}
        </span>
      ))}
      {want.length > got.length && (
        <span className={s.lineMissing}>…ещё {want.length - got.length} строк(и) не хватает</span>
      )}
    </pre>
  );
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
  const monacoRef = useRef<any>(null);

  const template = starterCode ?? (language === 'python' ? '# Ваше решение\n' : STARTER);
  const draftKey = draftOwner && stepId ? `ilmhona-draft:${draftOwner}:${stepId}` : null;
  const [code, setCode] = useState(() => {
    const fallback = initialCode || template;
    if (!draftKey || typeof window === 'undefined') return fallback;
    try {
      return window.localStorage.getItem(draftKey) ?? fallback;
    } catch {
      return fallback;
    }
  });
  const [copied, setCopied] = useState(false);
  const touchRef = useRef<HTMLTextAreaElement>(null);

  const updateCode = (value: string) => {
    setCode(value);
    if (!draftKey) return;
    try { window.localStorage.setItem(draftKey, value); } catch {}
  };

  const indentCode = () => {
    const field = touchRef.current;
    if (!field) return;
    const { selectionStart, selectionEnd } = field;
    updateCode(code.slice(0, selectionStart) + '    ' + code.slice(selectionEnd));
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(selectionStart + 4, selectionStart + 4);
    });
  };

  const sampleCases = testCases.filter(t => !t.isHidden);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [testInput, setTestInput] = useState('');
  const [customInput, setCustomInput] = useState(false);
  const [ioOpen, setIoOpen] = useState(true);

  useEffect(() => {
    setTestInput(sampleCases[sampleIdx]?.input ?? '');
    setRunResult(null);
  }, [sampleIdx, testCases.length]);

  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);

  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [submitCompiler, setSubmitCompiler] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [scoreAchieved, setScoreAchieved] = useState<number | null>(null);
  const [testCounts, setTestCounts] = useState<{ passed: number; total: number } | null>(null);
  const [resultsOpen, setResultsOpen] = useState(true);

  const [fontSize, setFontSize] = useState(14);
  const [fullscreen, setFullscreen] = useState(false);
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);

  const monacoTheme = theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark';

  // Ctrl/⌘+Enter внутри редактора запускает код; ref держит актуальную версию обработчика
  const runRef = useRef<() => void>(() => {});

  const handleEditorDidMount = (editor: any, monaco: any) => {
    monacoRef.current = monaco;
    monaco.editor.setTheme(monacoTheme);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  };

  useEffect(() => {
    monacoRef.current?.editor.setTheme(monacoTheme);
  }, [monacoTheme]);

  // ── Run against sample ────────────────────────────────────
  const handleRun = async () => {
    if (isRunning || isSubmitting) return;
    setIsRunning(true);
    setIoOpen(true);
    const expected = sampleCases[sampleIdx]?.expectedOutput ?? '';
    try {
      const res = await fetch('/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, input: testInput, language }),
      });
      const data = await res.json();

      if (!res.ok) {
        setRunResult({ output: null, error: data.error || 'Не удалось запустить код', compilerError: null, timeMs: null, expected });
      } else if (data.status === 'COMPILATION_ERROR') {
        setRunResult({ output: null, error: null, compilerError: data.compilerOutput || 'Ошибка компиляции', timeMs: 0, expected });
      } else if (data.status === 'TIME_LIMIT_EXCEEDED') {
        setRunResult({ output: null, error: 'Превышено время выполнения', compilerError: null, timeMs: null, expected });
      } else if (data.status === 'RUNTIME_ERROR') {
        setRunResult({ output: data.output || null, error: data.error || 'Ошибка во время выполнения', compilerError: null, timeMs: data.executionTimeMs ?? 0, expected });
      } else {
        setRunResult({ output: String(data.output ?? ''), error: null, compilerError: null, timeMs: data.executionTimeMs ?? 0, expected });
      }
    } catch (e: any) {
      setRunResult({ output: null, error: `Ошибка сети: ${e.message}`, compilerError: null, timeMs: null, expected });
    } finally {
      setIsRunning(false);
    }
  };
  runRef.current = handleRun;

  // ── Submit against full test suite ────────────────────────
  const handleSubmit = async () => {
    setIsSubmitting(true);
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
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitStatus('NETWORK_ERROR');
        setSubmitCompiler(data.error || 'Не удалось отправить решение');
        return;
      }
      setSubmitStatus(data.status);
      setSubmitCompiler(data.status === 'COMPILATION_ERROR' ? data.compilerOutput || 'Ошибка компиляции' : null);
      setTestResults(data.testResults || []);
      setScoreAchieved(data.score ?? null);
      setTestCounts({ passed: data.passedTests ?? 0, total: data.totalTests ?? 0 });

      if (data.status === 'ACCEPTED') {
        onSubmissionSuccess?.(data.score ?? 10);
      }
    } catch {
      setSubmitStatus('NETWORK_ERROR');
      setSubmitCompiler('Не удалось отправить решение. Проверьте подключение.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReset = () => {
    if (confirm('Вернуть начальный шаблон кода?')) updateCode(template);
  };

  const currentSample = sampleCases[sampleIdx];
  const busy = isRunning || isSubmitting;
  const showInput = customInput || (currentSample?.input ?? '') !== '';
  const ranOk = runResult && !runResult.error && !runResult.compilerError && runResult.output !== null;
  const matches = ranOk && normalize(runResult!.output!) === normalize(runResult!.expected);
  const boxCount = (showInput ? 1 : 0) + 1 + (ranOk ? 1 : 0);
  const hasSubmitResult = submitStatus !== null || isSubmitting;

  return (
    <div className={`${s.editor} ${fullscreen ? s.fullscreen : ''} ${className}`}>
      {/* ── Панель инструментов ── */}
      <div className={s.toolbar}>
        <div className={s.file}>
          <b>{language === 'python' ? 'main.py' : 'main.cpp'}</b>
          <span>{language === 'python' ? 'Python 3.11' : 'C++17'}</span>
        </div>
        <div className={s.tools}>
          <button onClick={handleCopy} className="icon-btn" title="Копировать код" aria-label="Копировать код">
            {copied ? <Check style={{ color: 'var(--success)' }} /> : <Copy />}
          </button>
          <button onClick={handleReset} className="icon-btn" title="Вернуть шаблон" aria-label="Вернуть начальный шаблон кода">
            <RotateCcw />
          </button>
          {touchEditor && <button type="button" className={s.indent} onClick={indentCode}>Отступ</button>}
          {!touchEditor && <span className={s.zoom} role="group" aria-label="Размер шрифта редактора">
            <button onClick={() => setFontSize(f => Math.max(12, f - 1))} aria-label="Уменьшить шрифт"><Minus size={14} /></button>
            <span className="num" aria-live="polite">{fontSize}</span>
            <button onClick={() => setFontSize(f => Math.min(22, f + 1))} aria-label="Увеличить шрифт"><Plus size={14} /></button>
          </span>}
          {!touchEditor && <button
            onClick={() => setFullscreen(f => !f)}
            className="icon-btn"
            title={fullscreen ? 'Свернуть' : 'На весь экран'}
            aria-label={fullscreen ? 'Свернуть редактор' : 'Развернуть редактор на весь экран'}
          >
            {fullscreen ? <Minimize2 /> : <Maximize2 />}
          </button>}
        </div>
      </div>

      {/* ── Редактор кода ── */}
      <div className={s.monaco}>
        {touchEditor ? (
          <textarea
            ref={touchRef}
            aria-label="Код программы"
            className={s.touchCode}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
            value={code}
            onChange={event => updateCode(event.target.value)}
          />
        ) : <Editor
          height="100%"
          language={language}
          theme={monacoTheme}
          value={code}
          onChange={val => updateCode(val || '')}
          beforeMount={defineIlmhonaThemes}
          onMount={handleEditorDidMount}
          loading={<div className="spinner" aria-label="Загрузка редактора" />}
          options={{
            fontSize,
            fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
            fontLigatures: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            insertSpaces: true,
            lineNumbers: 'on',
            renderLineHighlight: 'line',
            padding: { top: 16, bottom: 16 },
            wordWrap: 'off',
            glyphMargin: false,
            folding: true,
            smoothScrolling: true,
          }}
        />}
      </div>

      {/* ── Проверка на примере (сворачивается) ── */}
      <section className={s.io}>
        <div className={s.ioHead}>
          <button className={s.collapse} onClick={() => setIoOpen(o => !o)} aria-expanded={ioOpen}>
            {ioOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            Проверка на примере
            {runResult && !isRunning && (
              matches
                ? <span className="tag tag-success"><CheckCircle2 /> совпадает</span>
                : <span className="tag tag-danger"><XCircle /> отличается</span>
            )}
          </button>
          {sampleCases.length > 1 && (
            <div className="segmented" role="group" aria-label="Пример">
              {sampleCases.map((_, idx) => (
                <button key={idx} className={sampleIdx === idx ? 'active' : ''} onClick={() => setSampleIdx(idx)} aria-label={`Пример ${idx + 1}`}>
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>

        {ioOpen && (
          <div className={s.ioBody}>
            {runResult?.compilerError && (
              <div className={s.noteWarn}>
                <span><AlertTriangle size={16} /> Программа не скомпилировалась</span>
                <pre>{runResult.compilerError}</pre>
              </div>
            )}
            {runResult?.error && <div className={s.noteErr}><XCircle size={16} /> {runResult.error}</div>}

            <div className={s.ioGrid} style={{ gridTemplateColumns: `repeat(${boxCount}, minmax(0, 1fr))` }}>
              {showInput && (
                <label className={s.box}>
                  <span>Ввод</span>
                  <textarea rows={2} value={testInput} onChange={e => setTestInput(e.target.value)} placeholder="Данные для stdin" />
                </label>
              )}
              <div className={s.box}>
                <span>Ожидаемый вывод</span>
                <pre className={s.boxText}>{currentSample?.expectedOutput || <i className="subtle">(нет)</i>}</pre>
              </div>
              {ranOk && (
                <div className={`${s.box} ${matches ? s.boxOk : s.boxBad}`}>
                  <span>
                    Ваш вывод
                    {runResult!.timeMs !== null && <em className="num">{runResult!.timeMs} мс</em>}
                  </span>
                  <DiffOutput actual={runResult!.output!} expected={runResult!.expected} />
                </div>
              )}
            </div>

            {!showInput && (
              <button className={s.addInput} onClick={() => setCustomInput(true)}>+ Добавить свой ввод</button>
            )}
          </div>
        )}
      </section>

      {/* ── Результаты проверки на всех тестах ── */}
      {hasSubmitResult && (
        <section className={`${s.results} animate-fade-in`}>
          <div className={s.ioHead}>
            <button className={s.collapse} onClick={() => setResultsOpen(o => !o)} aria-expanded={resultsOpen}>
              {resultsOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
              Проверка на тестах
              {isSubmitting ? (
                <span className="subtle">идёт…</span>
              ) : submitStatus === 'ACCEPTED' ? (
                <span className="tag tag-success"><CheckCircle2 /> принято{scoreAchieved !== null && ` · +${scoreAchieved}`}</span>
              ) : (
                <span className="tag tag-danger"><XCircle /> не прошло</span>
              )}
            </button>
            {testCounts && !isSubmitting && <span className="subtle num">{testCounts.passed}/{testCounts.total}</span>}
          </div>

          {resultsOpen && (
            <div className={s.resultBody}>
              {submitCompiler && <pre className={s.compiler}>{submitCompiler}</pre>}
              {testResults.map(tr => (
                <div key={tr.testIndex} className={`${s.test} ${tr.passed ? '' : s.testErr}`}>
                  <div className={s.testHead}>
                    {tr.passed ? <CheckCircle2 size={15} className={s.ok} /> : <XCircle size={15} className={s.bad} />}
                    <b>Тест {tr.testIndex}{tr.isHidden && ' · скрытый'}</b>
                    <span className="subtle num">{tr.executionTimeMs} мс</span>
                  </div>
                  {!tr.isHidden && !tr.passed && (
                    <div className={s.testGrid}>
                      <div><span>Ввод</span><pre>{tr.input || '(пусто)'}</pre></div>
                      <div><span>Ожидалось</span><pre>{tr.expected}</pre></div>
                      <div><span>Получено</span><pre className={s.bad}>{tr.actual || tr.error || '(пусто)'}</pre></div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Действия: всегда внизу панели ── */}
      <div className={s.actions}>
        <button onClick={handleRun} disabled={busy} className={`btn ${s.runBtn}`} title={`Запустить (${isMac ? '⌘' : 'Ctrl'}+Enter)`}>
          <Play /> {isRunning ? 'Выполняется…' : 'Запустить'}
          <kbd>{isMac ? '⌘' : 'Ctrl'}+Enter</kbd>
        </button>
        <button onClick={handleSubmit} disabled={busy} className="btn btn-primary">
          <Send /> {isSubmitting ? 'Проверяем…' : 'Проверить'}
        </button>
      </div>
    </div>
  );
}
