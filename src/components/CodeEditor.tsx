'use client';

import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play, Send, RotateCcw, CheckCircle2, XCircle, AlertTriangle,
  Code2, Copy, Check, Maximize2, Minimize2, ZoomIn, ZoomOut,
  Info, Terminal, Layers, ChevronDown,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useTheme } from '@/components/ThemeProvider';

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
  assignmentId?: string;
  taskIndex?: number;
  testCases?: TestCase[];
  onSubmissionSuccess?: (score: number) => void;
  className?: string;
}

const STARTER = '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Ваше решение\n    return 0;\n}\n';

export default function CodeEditor({
  initialCode = '',
  starterCode = STARTER,
  stepId,
  assignmentId,
  taskIndex,
  testCases = [],
  onSubmissionSuccess,
  className = '',
}: CodeEditorProps) {
  const { theme } = useTheme();
  const monacoRef = useRef<any>(null);

  const [code, setCode] = useState(initialCode || starterCode);
  const [copied, setCopied] = useState(false);

  // Sample test navigation
  const sampleCases = testCases.filter(t => !t.isHidden);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [testInput, setTestInput] = useState('');

  useEffect(() => {
    if (sampleCases.length > 0) {
      setTestInput(sampleCases[sampleIdx]?.input ?? '');
    } else {
      setTestInput('');
    }
  }, [sampleIdx, testCases.length]);

  // Execution states
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Run result
  const [runResult, setRunResult] = useState<{
    output: string | null;
    error: string | null;
    compilerError: string | null;
    timeMs: number | null;
    matches: boolean;
    expected: string;
  } | null>(null);

  // Submit results
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [scoreAchieved, setScoreAchieved] = useState<number | null>(null);
  const [testCounts, setTestCounts] = useState<{ passed: number; total: number } | null>(null);

  // Active tab in results
  const [tab, setTab] = useState<'run' | 'tests' | 'compiler'>('run');

  // Editor options
  const [fontSize, setFontSize] = useState(14);
  const [fullscreen, setFullscreen] = useState(false);

  // Register Monaco themes before mount
  const handleEditorWillMount = (monaco: any) => {
    monaco.editor.defineTheme('ilmhona-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: '', foreground: '0F172A', background: 'FFFFFF' },
        { token: 'keyword', foreground: 'AF00DB', fontStyle: 'bold' },
        { token: 'keyword.control', foreground: 'AF00DB', fontStyle: 'bold' },
        { token: 'type', foreground: '0E7490', fontStyle: 'bold' },
        { token: 'type.identifier', foreground: '0E7490', fontStyle: 'bold' },
        { token: 'string', foreground: '0A7F3F' },
        { token: 'string.escape', foreground: '047857' },
        { token: 'number', foreground: 'B45309' },
        { token: 'comment', foreground: '6A737D', fontStyle: 'italic' },
        { token: 'comment.doc', foreground: '6A737D', fontStyle: 'italic' },
        { token: 'preprocessor', foreground: '9333EA', fontStyle: 'bold' },
        { token: 'preprocessor.directive', foreground: '9333EA', fontStyle: 'bold' },
        { token: 'function', foreground: '7C3AED' },
        { token: 'operator', foreground: '0284C7' },
        { token: 'delimiter', foreground: '334155' },
        { token: 'variable', foreground: '0F172A' },
        { token: 'identifier', foreground: '0F172A' },
      ],
      colors: {
        'editor.background': '#FFFFFF',
        'editor.foreground': '#0F172A',
        'editorLineNumber.foreground': '#94A3B8',
        'editorLineNumber.activeForeground': '#0284C7',
        'editor.lineHighlightBackground': '#F1F5F9',
        'editorCursor.foreground': '#00A8E8',
        'editor.selectionBackground': '#BAE6FD',
        'editor.inactiveSelectionBackground': '#E0F2FE',
        'editorIndentGuide.background': '#E2E8F0',
        'editorIndentGuide.activeBackground': '#CBD5E1',
      },
    });

    monaco.editor.defineTheme('ilmhona-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'C586C0' },
        { token: 'type', foreground: '4EC9B0' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
        { token: 'preprocessor', foreground: '9CDCFE' },
        { token: 'function', foreground: 'DCDCAA' },
      ],
      colors: {
        'editor.background': '#0B101C',
        'editor.foreground': '#E2E8F4',
        'editorLineNumber.foreground': '#3D4F66',
        'editorLineNumber.activeForeground': '#00A8E8',
        'editor.lineHighlightBackground': '#121A2B',
        'editorCursor.foreground': '#00A8E8',
        'editor.selectionBackground': '#1E3A5F',
        'editor.inactiveSelectionBackground': '#162744',
      },
    });
  };

  const handleEditorDidMount = (editor: any, monaco: any) => {
    monacoRef.current = monaco;
    const targetTheme = theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark';
    monaco.editor.setTheme(targetTheme);
  };

  // Sync Monaco theme on website theme toggle
  useEffect(() => {
    if (monacoRef.current) {
      const targetTheme = theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark';
      monacoRef.current.editor.setTheme(targetTheme);
    }
  }, [theme]);

  // ── Run against sample ────────────────────────────────────
  const handleRun = async () => {
    setIsRunning(true);
    setTab('run');
    const expected = sampleCases[sampleIdx]?.expectedOutput ?? '';
    try {
      const res = await fetch('/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, input: testInput }),
      });
      const data = await res.json();

      if (data.status === 'COMPILATION_ERROR') {
        setRunResult({ output: null, error: null, compilerError: data.compilerOutput || 'Ошибка компиляции', timeMs: 0, matches: false, expected });
        setTab('compiler');
      } else if (data.status === 'TIME_LIMIT_EXCEEDED') {
        setRunResult({ output: null, error: 'Превышен лимит времени выполнения (> 1.0 сек)', compilerError: null, timeMs: null, matches: false, expected });
      } else if (data.status === 'RUNTIME_ERROR') {
        setRunResult({ output: data.output || null, error: data.error || 'Ошибка выполнения (Runtime Error)', compilerError: null, timeMs: data.executionTimeMs ?? 0, matches: false, expected });
      } else {
        const actual = String(data.output ?? '');
        const matches = actual.trim().replace(/\r\n/g, '\n') === expected.trim().replace(/\r\n/g, '\n');
        setRunResult({ output: actual, error: null, compilerError: null, timeMs: data.executionTimeMs ?? 0, matches, expected });
      }
    } catch (e: any) {
      setRunResult({ output: null, error: `Ошибка сети: ${e.message}`, compilerError: null, timeMs: null, matches: false, expected });
    } finally {
      setIsRunning(false);
    }
  };

  // ── Submit against full test suite ────────────────────────
  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitStatus(null);
    setTestResults([]);
    setTab('tests');
    try {
      const res = await fetch('/api/code/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, stepId, assignmentId, taskIndex }),
      });
      const data = await res.json();
      setSubmitStatus(data.status);
      setTestResults(data.testResults || []);
      setScoreAchieved(data.score ?? null);
      setTestCounts({ passed: data.passedTests ?? 0, total: data.totalTests ?? 0 });

      if (data.status === 'ACCEPTED') {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
        onSubmissionSuccess?.(data.score ?? 10);
      }
    } catch (e: any) {
      setSubmitStatus('NETWORK_ERROR');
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
    if (confirm('Сбросить код к начальному шаблону?')) setCode(starterCode);
  };

  const currentSample = sampleCases[sampleIdx];
  const hasResults = runResult !== null || submitStatus !== null;

  const tbtnStyle: React.CSSProperties = {
    display: 'flex', alignItems: 'center', gap: 4,
    padding: '4px 8px', borderRadius: 6, fontSize: 12,
    background: 'var(--surface)', border: '1px solid var(--border)', cursor: 'pointer',
    color: 'var(--text-muted)', transition: 'all 0.12s',
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        overflow: 'hidden',
        height: '100%',
        minHeight: 560,
        position: fullscreen ? 'fixed' : 'relative',
        inset: fullscreen ? 0 : 'auto',
        zIndex: fullscreen ? 100 : 'auto',
        boxShadow: 'var(--shadow-sm)',
      }}
      className={className}
    >
      {/* ── Info banner ─────────────────────────────────────── */}
      <div style={{
        background: theme === 'light' ? '#f0f9ff' : 'rgba(0,168,232,0.08)',
        borderBottom: `1px solid ${theme === 'light' ? '#bae6fd' : 'rgba(0,168,232,0.2)'}`,
        padding: '8px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
        fontSize: 12,
        color: theme === 'light' ? '#0369a1' : '#60b8d8',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Info style={{ width: 14, height: 14, flexShrink: 0 }} />
          <span>Тестируется через <strong style={{ color: theme === 'light' ? '#0284c7' : 'var(--primary)' }}>stdin → stdout</strong> · Лимит: <strong style={{ color: theme === 'light' ? '#0284c7' : 'var(--primary)' }}>1.0 сек</strong>, 256 МБ</span>
        </span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          fontWeight: 700,
          background: theme === 'light' ? '#e0f2fe' : 'rgba(0,168,232,0.12)',
          color: theme === 'light' ? '#0284c7' : 'var(--primary)',
          padding: '2px 8px',
          borderRadius: 5,
          border: `1px solid ${theme === 'light' ? '#bae6fd' : 'rgba(0,168,232,0.25)'}`,
        }}>C++17 · GCC</span>
      </div>

      {/* ── Toolbar ─────────────────────────────────────────── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '7px 12px',
        background: 'var(--surface-2)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--text)', fontWeight: 600 }}>
          <Code2 style={{ width: 15, height: 15, color: 'var(--primary-accessible)' }} />
          <span>Код программы</span>
          <div style={{ width: 1, height: 14, background: 'var(--border)' }} />
          <button onClick={handleCopy} style={tbtnStyle} title="Копировать код">
            {copied ? <Check style={{ width: 13, height: 13, color: 'var(--success)' }} /> : <Copy style={{ width: 13, height: 13 }} />}
            <span>{copied ? 'Скопировано' : 'Копировать'}</span>
          </button>
          <button onClick={handleReset} style={tbtnStyle} title="Сбросить код">
            <RotateCcw style={{ width: 13, height: 13 }} />
            <span>Сбросить</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
            <button onClick={() => setFontSize(f => Math.max(12, f - 1))} style={{ ...tbtnStyle, border: 'none', padding: '3px 7px' }}><ZoomOut style={{ width: 12, height: 12 }} /></button>
            <span style={{ fontSize: 11, fontFamily: 'var(--font-mono)', padding: '0 4px', color: 'var(--text-muted)', minWidth: 22, textAlign: 'center' }}>{fontSize}</span>
            <button onClick={() => setFontSize(f => Math.min(22, f + 1))} style={{ ...tbtnStyle, border: 'none', padding: '3px 7px' }}><ZoomIn style={{ width: 12, height: 12 }} /></button>
          </div>
          <button onClick={() => setFullscreen(f => !f)} style={tbtnStyle} title={fullscreen ? 'Свернуть' : 'На весь экран'}>
            {fullscreen ? <Minimize2 style={{ width: 13, height: 13 }} /> : <Maximize2 style={{ width: 13, height: 13 }} />}
          </button>
        </div>
      </div>

      {/* ── Monaco editor container ─────────────────────────── */}
      <div style={{ flex: 1, minHeight: 240, position: 'relative', background: theme === 'light' ? '#ffffff' : '#0b101c' }}>
        <Editor
          height="100%"
          language="cpp"
          theme={theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark'}
          value={code}
          onChange={val => setCode(val || '')}
          beforeMount={handleEditorWillMount}
          onMount={handleEditorDidMount}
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
            padding: { top: 12, bottom: 12 },
            wordWrap: 'off',
            glyphMargin: false,
            folding: true,
            smoothScrolling: true,
          }}
        />
      </div>

      {/* ── Sample test selector & test inputs ──────────────── */}
      <div style={{
        background: 'var(--surface)',
        borderTop: '1px solid var(--border)',
        padding: '10px 14px',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>
              Тестовый ввод и вывод:
            </span>
            {sampleCases.length > 1 && (
              <div style={{ display: 'flex', gap: 4 }}>
                {sampleCases.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSampleIdx(idx)}
                    style={{
                      padding: '2px 8px',
                      borderRadius: 5,
                      fontSize: 11.5,
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 700,
                      border: '1px solid',
                      cursor: 'pointer',
                      background: sampleIdx === idx ? 'var(--primary)' : 'var(--surface-2)',
                      color: sampleIdx === idx ? '#fff' : 'var(--text-muted)',
                      borderColor: sampleIdx === idx ? 'var(--primary)' : 'var(--border)',
                      transition: 'all 0.12s',
                    }}
                  >
                    Тест {idx + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-3)', fontStyle: 'italic' }}>
            {sampleCases.length > 0 ? 'Данные подставляются автоматически' : 'Нет входных данных'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {/* Input box */}
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 4 }}>
              Входные данные (stdin):
            </div>
            <textarea
              rows={2}
              value={testInput}
              onChange={e => setTestInput(e.target.value)}
              placeholder="(нет входных данных)"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'none',
                fontSize: 12.5,
                fontFamily: 'var(--font-mono)',
                color: 'var(--text)',
                lineHeight: 1.5,
              }}
            />
          </div>

          {/* Expected output box */}
          <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px' }}>
            <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 4 }}>
              Ожидаемый вывод:
            </div>
            <div style={{
              fontSize: 12.5,
              fontFamily: 'var(--font-mono)',
              color: 'var(--success)',
              whiteSpace: 'pre-wrap',
              minHeight: 36,
              lineHeight: 1.5,
              fontWeight: 600,
            }}>
              {currentSample?.expectedOutput || <span style={{ color: 'var(--text-3)', fontStyle: 'italic', fontWeight: 400 }}>(нет вывода)</span>}
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={handleRun}
              disabled={isRunning || isSubmitting}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 7, fontSize: 13, fontWeight: 600,
                background: 'var(--surface)', color: 'var(--text)',
                border: '1px solid var(--border)', cursor: 'pointer',
                opacity: (isRunning || isSubmitting) ? 0.5 : 1,
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.15s',
              }}
            >
              <Play style={{ width: 13, height: 13, color: 'var(--success)', fill: 'var(--success)' }} className={isRunning ? 'animate-spin' : ''} />
              {isRunning ? 'Выполнение...' : 'Запустить код'}
            </button>

            <button
              onClick={handleSubmit}
              disabled={isRunning || isSubmitting}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 18px', borderRadius: 7, fontSize: 13, fontWeight: 700,
                background: 'var(--success)', color: '#fff',
                border: '1px solid var(--success)', cursor: 'pointer',
                opacity: (isRunning || isSubmitting) ? 0.5 : 1,
                boxShadow: '0 2px 8px rgba(22,163,74,0.25)',
                transition: 'all 0.15s',
              }}
            >
              <Send style={{ width: 13, height: 13 }} />
              {isSubmitting ? 'Проверка...' : 'Отправить на проверку'}
            </button>
          </div>

          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Максимум 10 баллов за решение
          </span>
        </div>
      </div>

      {/* ── Results drawer ──────────────────────────────────── */}
      {hasResults && (
        <div style={{
          borderTop: '1px solid var(--border)',
          background: 'var(--surface)',
          flexShrink: 0,
          maxHeight: 240,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }} className="animate-fade-in">
          {/* Tabs */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            padding: '0 12px',
            background: 'var(--surface-2)',
            borderBottom: '1px solid var(--border)',
            flexShrink: 0,
          }}>
            <TabBtn active={tab === 'run'} onClick={() => setTab('run')} icon={<Terminal style={{ width: 12, height: 12 }} />} label="Вывод" />
            {testResults.length > 0 && (
              <TabBtn active={tab === 'tests'} onClick={() => setTab('tests')} icon={<Layers style={{ width: 12, height: 12 }} />} label={`Тесты (${testCounts?.passed}/${testCounts?.total})`} />
            )}
            {runResult?.compilerError && (
              <TabBtn active={tab === 'compiler'} onClick={() => setTab('compiler')} icon={<AlertTriangle style={{ width: 12, height: 12 }} />} label="Ошибки" warn />
            )}
          </div>

          {/* Tab content */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {/* Run tab */}
            {tab === 'run' && runResult && (
              <div style={{ padding: '12px 14px', fontSize: 12.5, fontFamily: 'var(--font-mono)' }}>
                {runResult.compilerError ? (
                  <div style={{ color: theme === 'light' ? '#b45309' : '#fbbf24', background: 'rgba(217,119,6,0.08)', padding: '10px 12px', borderRadius: 7, border: '1px solid rgba(217,119,6,0.25)' }}>
                    <div style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <AlertTriangle style={{ width: 14, height: 14 }} /> Ошибка компиляции:
                    </div>
                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontSize: 11.5 }}>{runResult.compilerError}</pre>
                  </div>
                ) : runResult.error ? (
                  <div style={{ color: 'var(--danger)', background: 'rgba(220,38,38,0.08)', padding: '10px 12px', borderRadius: 7, border: '1px solid rgba(220,38,38,0.2)' }}>{runResult.error}</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'var(--font-sans)' }}>
                      {runResult.matches ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(22,163,74,0.1)', color: 'var(--success)', border: '1px solid rgba(22,163,74,0.3)', borderRadius: 6, padding: '4px 10px', fontWeight: 700, fontSize: 12 }}>
                          <CheckCircle2 style={{ width: 14, height: 14 }} /> Вывод совпадает с примером!
                        </span>
                      ) : (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(217,119,6,0.1)', color: 'var(--warning)', border: '1px solid rgba(217,119,6,0.3)', borderRadius: 6, padding: '4px 10px', fontWeight: 700, fontSize: 12 }}>
                          <AlertTriangle style={{ width: 14, height: 14 }} /> Вывод отличается от ожидаемого
                        </span>
                      )}
                      {runResult.timeMs !== null && (
                        <span style={{ fontSize: 11, color: 'var(--text-3)' }}>Время: {runResult.timeMs} мс</span>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <OutputBox label="Вывод программы" value={runResult.output || '(нет вывода)'} color="var(--text)" />
                      <OutputBox label="Ожидаемый вывод" value={runResult.expected || '(нет вывода)'} color="var(--success)" />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tests tab */}
            {tab === 'tests' && (
              <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'var(--font-sans)', fontSize: 12.5, paddingBottom: 8, borderBottom: '1px solid var(--border)' }}>
                  <span style={{
                    fontWeight: 700, padding: '3px 10px', borderRadius: 5,
                    background: submitStatus === 'ACCEPTED' ? 'rgba(22,163,74,0.12)' : 'rgba(220,38,38,0.12)',
                    color: submitStatus === 'ACCEPTED' ? 'var(--success)' : 'var(--danger)',
                    border: `1px solid ${submitStatus === 'ACCEPTED' ? 'rgba(22,163,74,0.3)' : 'rgba(220,38,38,0.3)'}`,
                  }}>
                    {submitStatus === 'ACCEPTED' ? '✓ Решение принято' : '✗ Решение отклонено'}
                    {scoreAchieved !== null && ` · +${scoreAchieved} баллов`}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>
                    Пройдено {testCounts?.passed} из {testCounts?.total} тестов
                  </span>
                </div>
                {testResults.map(tr => (
                  <div key={tr.testIndex} style={{
                    padding: '8px 10px', borderRadius: 7, fontSize: 12,
                    fontFamily: 'var(--font-mono)', border: '1px solid',
                    background: tr.passed ? 'rgba(22,163,74,0.06)' : 'rgba(220,38,38,0.06)',
                    borderColor: tr.passed ? 'rgba(22,163,74,0.25)' : 'rgba(220,38,38,0.25)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-sans)', marginBottom: 4 }}>
                      {tr.passed
                        ? <CheckCircle2 style={{ width: 13, height: 13, color: 'var(--success)' }} />
                        : <XCircle style={{ width: 13, height: 13, color: 'var(--danger)' }} />}
                      <span style={{ fontWeight: 700, color: tr.passed ? 'var(--success)' : 'var(--danger)' }}>
                        Тест #{tr.testIndex} — {tr.passed ? 'Успешно' : 'Неверный ответ'}
                      </span>
                      <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-3)' }}>{tr.executionTimeMs} мс</span>
                    </div>
                    {!tr.isHidden ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, fontSize: 11 }}>
                        <MiniBox label="Входные данные" value={tr.input || '(пусто)'} />
                        <MiniBox label="Ожидается" value={tr.expected} success />
                        <MiniBox label="Ваш вывод" value={tr.actual || tr.error || '(пусто)'} fail={!tr.passed} />
                      </div>
                    ) : (
                      <div style={{ fontSize: 11.5, color: 'var(--text-3)', fontStyle: 'italic' }}>
                        {tr.passed ? '✓ Скрытый тест пройден' : '✗ Скрытый тест не пройден'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Compiler tab */}
            {tab === 'compiler' && (
              <div style={{ padding: '12px 14px', fontFamily: 'var(--font-mono)', fontSize: 12, color: theme === 'light' ? '#b45309' : '#fbbf24', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                {runResult?.compilerError || 'Нет ошибок компилятора.'}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────
function TabBtn({ active, onClick, icon, label, warn }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; warn?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 5,
        padding: '7px 12px', fontSize: 12, fontWeight: 600,
        background: active ? 'var(--surface)' : 'transparent',
        color: warn ? 'var(--warning)' : active ? 'var(--primary-accessible)' : 'var(--text-muted)',
        border: 'none',
        borderBottom: active ? `2px solid ${warn ? 'var(--warning)' : 'var(--primary-accessible)'}` : '2px solid transparent',
        cursor: 'pointer',
        transition: 'all 0.12s',
      }}
    >
      {icon}{label}
    </button>
  );
}

function OutputBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 7, padding: '7px 10px' }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>{label}</div>
      <pre style={{ margin: 0, fontSize: 12, fontFamily: 'var(--font-mono)', color, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{value}</pre>
    </div>
  );
}

function MiniBox({ label, value, success, fail }: { label: string; value: string; success?: boolean; fail?: boolean }) {
  const color = success ? 'var(--success)' : fail ? 'var(--danger)' : 'var(--text)';
  return (
    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 5, padding: '6px 8px' }}>
      <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-3)', marginBottom: 2, fontFamily: 'var(--font-sans)' }}>{label}</div>
      <div style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)', color, whiteSpace: 'pre-wrap', lineHeight: 1.4 }}>{value}</div>
    </div>
  );
}
