'use client';

import { mono } from '@/app/fonts';
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import Editor, { loader, type OnMount } from '@monaco-editor/react';
import { pythonDiagnostic } from '@/lib/python-diagnostic';
import {
  ChevronDown, ChevronUp, CheckCircle2, Copy, CornerDownRight,
  Maximize2, Minimize2, Minus, MoreHorizontal, Play, Plus, RotateCcw, XCircle,
} from 'lucide-react';
import { useStudyPreference } from '@/lib/study-preferences';
import { authHref, safeAuthReturnTo } from '@/lib/auth-return';
import {
  acknowledgeCodeDraft, completeGuestDraftHandoff, createCodeDraft, guestDraftKey, hasCodeDraftConflict, isNewerServerVersion,
  localDraftStorage, prepareGuestDraftHandoff, readCodeDraft, readDraftRecovery,
  readGuestDraftHandoff, saveDraftRecovery, sessionDraftStorage, userDraftKey, writeCodeDraft,
  type CodeDraft, type GuestDraftHandoff,
} from '@/lib/code-drafts';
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
  expectedDisplay?: string;
  inputLabel?: string;
  fixtures?: { name: string; content: string }[];
  resultFile?: string;
  requirements?: string[];
  probe?: boolean;
  propertyCheck?: boolean;
  normalizeHorizontalSpace?: boolean;
  compareListTokens?: boolean;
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
  failureType?: string;
  passed: boolean;
  input: string;
  expected: string;
  actual: string;
  isHidden: boolean;
  error?: string;
  executionTimeMs: number;
}

function failureLabel(status?: string) {
  switch (status) {
    case 'COMPILATION_ERROR': return 'Ошибка компиляции или синтаксиса';
    case 'RUNTIME_ERROR': return 'Ошибка выполнения';
    case 'TIME_LIMIT_EXCEEDED': return 'Превышено время выполнения';
    case 'WRONG_ANSWER': return 'Ответ не прошёл проверку';
    default: return 'Не пройдено';
  }
}

interface CodeEditorProps {
  initialCode?: string;
  userCode?: string | null;
  userCodeUpdatedAt?: string | null;
  returnTo?: string;
  starterCode?: string;
  stepId?: string;
  language?: 'cpp' | 'python';
  draftOwner?: string;
  touchEditor?: boolean;
  mobileResult?: boolean;
  onShowResults?: () => void;
  assignmentId?: string;
  taskIndex?: number;
  testCases?: TestCase[];
  canSubmit?: boolean;
  inlineIO?: boolean;
  onSubmissionSuccess?: (score: number, reward: number) => void;
  onServerCodeSaved?: (code: string, updatedAt: string) => void;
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
type DraftChoice = { kind: 'local' | 'guest' | 'tab'; draft: CodeDraft };

const STARTER = '#include <iostream>\nusing namespace std;\n\nint main() {\n    // Ваше решение\n    return 0;\n}\n';
const text = (value: unknown) => typeof value === 'string' ? value : '';
const asRecord = (data: unknown): Record<string, unknown> | null =>
  data && typeof data === 'object' && !Array.isArray(data) ? data as Record<string, unknown> : null;

async function readExecution(res: Response, onProgress: (event: ExecutionEvent) => void) {
  if (!res.headers.get('content-type')?.includes(executionStreamType) || !res.body) {
    return { ok: res.ok, status: res.status, data: asRecord(await res.json().catch(() => null)) };
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return { ok: false, status: 502, data: null };
      buffer += value;
      const records = buffer.split('\n');
      buffer = records.pop() ?? '';
      for (const line of records) {
        const message = JSON.parse(line);
        if (message.type === 'progress' && Object.hasOwn(executionLabels, message.stage)) {
          onProgress({ stage: message.stage, total: message.total, completed: message.completed });
        } else if (message.type === 'result') {
          return { ok: message.status >= 200 && message.status < 300, status: message.status, data: asRecord(message.data) };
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
  for (const [name, background] of [['ilmhona-light', '#0d2742'], ['ilmhona-dark', '#0a0f17']]) {
    monaco.editor.defineTheme(name, {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: '8FD3FF' },
        { token: 'type', foreground: '8FD3FF' },
        { token: 'string', foreground: '7EE0B5' },
        { token: 'function', foreground: 'FFC933' },
        { token: 'number', foreground: 'FFC933' },
        { token: 'comment', foreground: 'A4B4C5', fontStyle: 'italic' },
      ],
      colors: {
        'editor.background': background,
        'editor.foreground': '#E6EDF5',
        'editorLineNumber.foreground': '#A4B4C5',
        'editorLineNumber.activeForeground': '#FFFFFF',
        'editor.lineHighlightBackground': '#19334A',
        'editorCursor.foreground': '#FFFFFF',
        'editor.selectionBackground': '#365875',
      },
    });
  }
}


export default function CodeEditor({
  initialCode,
  userCode = null,
  userCodeUpdatedAt = null,
  returnTo,
  starterCode,
  language = 'cpp',
  draftOwner,
  touchEditor = false,
  mobileResult = false,
  onShowResults,
  stepId,
  assignmentId,
  taskIndex,
  testCases = [],
  canSubmit = true,
  inlineIO = false,
  onSubmissionSuccess,
  onServerCodeSaved,
  onDraftChange,
  className = '',
}: CodeEditorProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const uid = useId();
  const template = starterCode ?? (language === 'python' ? '# Ваше решение\n' : STARTER);
  const draftId = stepId ?? (assignmentId ? `assignment:${assignmentId}` : null);
  const draftKey = draftId ? (draftOwner ? userDraftKey(draftOwner, draftId) : guestDraftKey(draftId)) : null;
  const [code, setCode] = useState(initialCode ?? template);
  const [draftReady, setDraftReady] = useState(!draftKey);
  const draftReadyRef = useRef(!draftKey);
  const codeRef = useRef(code);
  const draftRef = useRef<CodeDraft | null>(null);
  const serverVersion = useRef({ code: userCode, updatedAt: userCodeUpdatedAt });
  const pendingHandoff = useRef<GuestDraftHandoff | null>(null);
  const conflictRef = useRef(false);
  const [draftChoices, setDraftChoices] = useState<DraftChoice[]>([]);
  const [recoveries, setRecoveries] = useState<CodeDraft[]>([]);
  const [storageNotice, setStorageNotice] = useState('');
  const [authRequired, setAuthRequired] = useState(false);
  const [sessionMismatch, setSessionMismatch] = useState(false);
  const requiresSignIn = Boolean(draftId && !draftOwner) || authRequired;
  const signInReturnTo = safeAuthReturnTo(returnTo)
    ?? (typeof window !== 'undefined' ? safeAuthReturnTo(window.location.pathname + window.location.search + window.location.hash) : null);
  const draftStorage = () => draftOwner ? localDraftStorage() : sessionDraftStorage();

  function persistDraft(draft: CodeDraft) {
    const storage = draftStorage();
    const existing = draftKey ? readCodeDraft(storage, draftKey) : null;
    const previous = draftRef.current;
    if (draftKey && existing && previous && existing.code !== previous.code &&
        existing.code !== draft.code && (existing.updatedAt ?? 0) >= (previous.updatedAt ?? 0)) {
      const archived = saveDraftRecovery(storage, draftKey, [draft, existing, ...readDraftRecovery(storage, draftKey)]);
      setRecoveries(archived.drafts);
      conflictRef.current = true;
      setDraftChoices([{ kind: 'tab', draft }, { kind: 'local', draft: existing }]);
      setStorageNotice(archived.saved ? 'Код изменён в другой вкладке. Выберите нужную версию.' :
        'Версии кода расходятся. Скопируйте свой код перед продолжением.');
      return false;
    }
    const saved = !draftKey || writeCodeDraft(storage, draftKey, draft);
    if (saved) draftRef.current = draft;
    setStorageNotice(saved ? '' : 'Браузер не сохранил черновик. Скопируйте код перед закрытием страницы.');
    return saved;
  }

  useEffect(() => {
    if (!draftKey || !draftId) return;
    const storage = draftStorage();
    let saved = readCodeDraft(storage, draftKey);
    if (initialCode !== undefined && initialCode !== (userCode ?? template) && !saved) {
      saved = { version: 1, code: initialCode, updatedAt: null, baseCode: null, baseUpdatedAt: null };
    }
    const handoff = draftOwner && signInReturnTo ? readGuestDraftHandoff(draftOwner, draftId, signInReturnTo) : null;
    pendingHandoff.current = handoff;
    setRecoveries(readDraftRecovery(storage, draftKey));
    const choices: DraftChoice[] = [];
    if (initialCode !== undefined && saved && initialCode !== saved.code && initialCode !== (userCode ?? template)) {
      choices.push({ kind: 'tab', draft: createCodeDraft(initialCode, userCode, userCodeUpdatedAt) });
      choices.push({ kind: 'local', draft: saved });
    }
    if (handoff) {
      if ((saved && saved.code !== handoff.draft.code) || (userCode !== null && userCode !== handoff.draft.code)) {
        choices.push({ kind: 'guest', draft: handoff.draft });
        if (saved && saved.code !== handoff.draft.code && saved.code !== userCode) choices.push({ kind: 'local', draft: saved });
      } else saved = handoff.draft;
    } else if (saved && hasCodeDraftConflict(saved, userCode)) choices.push({ kind: 'local', draft: saved });

    if (choices.length) {
      conflictRef.current = true;
      setDraftChoices(choices);
      codeRef.current = userCode ?? template;
      setCode(codeRef.current);
      onDraftChange?.(codeRef.current);
    } else if (saved) {
      const restored = createCodeDraft(saved.code, userCode, userCodeUpdatedAt, saved.updatedAt ?? Date.now());
      codeRef.current = restored.code;
      setCode(restored.code);
      onDraftChange?.(restored.code);
      const stored = persistDraft(restored);
      if (handoff && stored) {
        completeGuestDraftHandoff(handoff);
        pendingHandoff.current = null;
      }
    }
    draftReadyRef.current = true;
    setDraftReady(true);
  }, [draftKey]); // A step has its own keyed editor and one restoration pass.

  useEffect(() => {
    if (userCode === null || !userCodeUpdatedAt || !isNewerServerVersion(userCodeUpdatedAt, serverVersion.current.updatedAt)
      || (serverVersion.current.code === userCode && serverVersion.current.updatedAt === userCodeUpdatedAt)) return;
    serverVersion.current = { code: userCode, updatedAt: userCodeUpdatedAt };
    if (draftRef.current) draftRef.current = { ...draftRef.current, baseCode: userCode, baseUpdatedAt: userCodeUpdatedAt };
    if (draftKey && !conflictRef.current && !acknowledgeCodeDraft(draftStorage(), draftKey, userCode, userCodeUpdatedAt, draftRef.current ?? undefined)) {
      setStorageNotice('Браузер не сохранил черновик. Скопируйте код перед закрытием страницы.');
    }
  }, [userCode, userCodeUpdatedAt, draftKey]);

  const updateCode = (value: string) => {
    if (!draftReadyRef.current || conflictRef.current) return;
    codeRef.current = value;
    setCode(value);
    onDraftChange?.(value);
    persistDraft(createCodeDraft(value, serverVersion.current.code, serverVersion.current.updatedAt));
  };

  function chooseDraft(value: string, candidate?: CodeDraft) {
    const chosen = createCodeDraft(value, serverVersion.current.code, serverVersion.current.updatedAt, candidate?.updatedAt ?? Date.now());
    if (draftKey) {
      const other = draftChoices.length ? draftChoices.map(choice => choice.draft)
        : [draftRef.current ?? createCodeDraft(codeRef.current, serverVersion.current.code, serverVersion.current.updatedAt)];
      if (draftChoices.length && serverVersion.current.code !== null) {
        other.push(createCodeDraft(serverVersion.current.code, serverVersion.current.code, serverVersion.current.updatedAt));
      }
      // Archive both sides before replacing the primary copy; either write can fail.
      const recovery = saveDraftRecovery(draftStorage(), draftKey, [...other, ...recoveries, chosen]);
      if (!recovery.saved) {
        setStorageNotice('Не удалось сохранить другие версии. Выбор пока не применён: скопируйте нужный код или освободите место в браузере.');
        return;
      }
      setRecoveries(recovery.drafts);
    }
    draftRef.current = draftKey ? readCodeDraft(draftStorage(), draftKey) : draftRef.current;
    conflictRef.current = false;
    setDraftChoices([]);
    codeRef.current = value;
    setCode(value);
    onDraftChange?.(value);
    const saved = persistDraft(chosen);
    if (saved && pendingHandoff.current) {
      completeGuestDraftHandoff(pendingHandoff.current);
      pendingHandoff.current = null;
    }
  }

  function signInAndContinue() {
    if (!draftId || !signInReturnTo) return;
    if (!draftOwner) {
      const hasDraft = draftRef.current !== null || codeRef.current !== template;
      if (!prepareGuestDraftHandoff({ stepId: draftId, returnTo: signInReturnTo, code: hasDraft ? codeRef.current : undefined })) {
        setStorageNotice('Не удалось сохранить код для входа. Скопируйте его и повторите переход.');
        return;
      }
    } else if (!persistDraft(createCodeDraft(codeRef.current, serverVersion.current.code, serverVersion.current.updatedAt))) return;
    router.push(authHref('login', signInReturnTo));
  }

  useEffect(() => {
    if (!draftKey || !draftOwner) return;
    let disposed = false;
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!res.ok || disposed) return;
        const identity = (await res.json()).user?.id ?? null;
        if (!disposed && identity !== draftOwner) {
          setSessionMismatch(true);
          setStorageNotice('В другой вкладке изменился аккаунт. Этот черновик оставлен для прежнего ученика. Обновите страницу.');
        }
      } catch { /* Connection errors are handled when submitting. */ }
    };
    const onFocus = () => { void checkSession(); };
    const onVisibility = () => { if (!document.hidden) void checkSession(); };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== draftKey || !event.newValue || !draftReadyRef.current) return;
      const incoming = readCodeDraft(localDraftStorage(), draftKey);
      const previous = draftRef.current;
      if (!incoming || !previous || incoming.code === codeRef.current ||
          (incoming.updatedAt ?? 0) < (previous.updatedAt ?? 0)) return;
      conflictRef.current = true;
      setDraftChoices([{ kind: 'tab', draft: createCodeDraft(codeRef.current, serverVersion.current.code, serverVersion.current.updatedAt) },
        { kind: 'local', draft: incoming }]);
      setStorageNotice('Другая вкладка изменила код. Сравните версии, прежде чем продолжить.');
    };
    void checkSession();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('storage', onStorage);
    return () => {
      disposed = true;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('storage', onStorage);
    };
  }, [draftKey, draftOwner]);

  const [copyState, setCopyState] = useState<'none' | 'copied' | 'failed'>('none');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const plainRef = useRef<HTMLTextAreaElement>(null);
  const settings = useDismissibleDetails();
  const mounted = useRef(false);
  const workspace = useRef<HTMLDialogElement>(null);
  const fullscreenReturn = useRef<HTMLElement | null>(null);
  const [panel, setPanel] = useState<Panel>('console');
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelHeight, setPanelHeight] = useState(32);
  const [plainEditor, setPlainEditor] = useState(false);
  const [monacoReady, setMonacoReady] = useState(false);
  const [fontSize, setFontSize] = useStudyPreference('editor-font-size', 14, isEditorFontSize);
  const [fullscreen, setFullscreen] = useState(false);
  const effectiveInlineIO = inlineIO && !fullscreen;
  const effectiveTouch = touchEditor && !fullscreen;
  const [isMac, setIsMac] = useState(false);
  const usePlain = touchEditor || plainEditor;
  const monacoTheme = theme === 'light' ? 'ilmhona-light' : 'ilmhona-dark';

  const sampleCases = testCases.filter(tc => !tc.isHidden && !tc.probe);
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
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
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

  useLayoutEffect(() => {
    const dialog = workspace.current;
    if (!dialog) return;
    if (fullscreen) {
      // A modal enters the browser's top layer without remounting the editor.
      dialog.close();
      dialog.showModal();
      return () => dialog.close();
    }
    if (!dialog.open) dialog.show();
    if (fullscreenReturn.current) {
      const target = fullscreenReturn.current;
      fullscreenReturn.current = null;
      requestAnimationFrame(() => { if (target.isConnected) target.focus(); });
    }
  }, [fullscreen]);

  const runRef = useRef<() => void>(() => {});
  const handleEditorDidMount: OnMount = (editor, monaco) => {
    setMonacoReady(true);
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => runRef.current());
  };

  const start = (kind: Busy) => {
    if (active.current || !draftReadyRef.current || conflictRef.current) return null;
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
    if (effectiveTouch) {
      if (focus && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      onShowResults?.();
    }
  }

  const handleRun = async () => {
    if (sessionMismatch) return;
    if (requiresSignIn) { signInAndContinue(); return; }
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
        body: JSON.stringify({ code, input: stdin, language, stepId, expectedUserId: draftOwner }),
        signal: request.controller.signal,
      });
      const response = await readExecution(res, event => {
        if (active.current === request && mounted.current) setStage(event);
      });
      if (active.current === request) {
        if (response.status === 401) setAuthRequired(true);
        if (response.status === 409) setSessionMismatch(true);
        setRunResult(asRunState(response.data, response, source, language));
      }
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
    if (!canSubmit || sessionMismatch) return;
    if (requiresSignIn) { signInAndContinue(); return; }
    const request = start('submit');
    if (!request) return;
    const snapshot = code;
    setSubmittedCode(snapshot);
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
        body: JSON.stringify({ code: snapshot, stepId, assignmentId, taskIndex, expectedUserId: draftOwner }),
        signal: request.controller.signal,
      });
      const { ok, data, status: transportStatus } = await readExecution(res, event => {
        if (active.current === request && mounted.current) setStage(event);
      });
      if (active.current !== request) return;
      if (ok && data?.status === 'ACCEPTED') onSubmissionSuccess?.(typeof data.score === 'number' ? data.score : 10, typeof data.rewardGranted === 'number' ? data.rewardGranted : 0);
      if (ok && text(data?.status) && typeof data?.userCodeUpdatedAt === 'string') {
        onServerCodeSaved?.(snapshot, data.userCodeUpdatedAt);
        if (isNewerServerVersion(data.userCodeUpdatedAt, serverVersion.current.updatedAt)) {
          serverVersion.current = { code: snapshot, updatedAt: data.userCodeUpdatedAt };
          draftRef.current = createCodeDraft(codeRef.current, snapshot, data.userCodeUpdatedAt, draftRef.current?.updatedAt ?? Date.now());
        }
        const saved = !draftKey || acknowledgeCodeDraft(draftStorage(), draftKey, snapshot, data.userCodeUpdatedAt,
          mounted.current ? draftRef.current ?? undefined : undefined);
        if (!saved && mounted.current) setStorageNotice('Браузер не сохранил черновик. Скопируйте код перед закрытием страницы.');
      }
      if (!mounted.current) return;
      if (transportStatus === 409) { setSessionMismatch(true); setSubmitStatus('NETWORK_ERROR'); setSubmitCompiler('Аккаунт изменился в другой вкладке. Обновите страницу.'); return; }
      if (transportStatus === 401 && draftId) {
        setAuthRequired(true);
        setSubmitStatus('AUTH_REQUIRED');
        setSubmitCompiler(null);
        return;
      }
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

  const pythonHelp = language === 'python' && runResult && !runResult.ok
    ? pythonDiagnostic(runResult.stderr || runResult.detail || '')
    : null;
  const sample = runResult?.source.sample;
  const matches = runResult?.ok && sample && !sample.propertyCheck
    ? language === 'python'
      ? matchesPythonOutput(runResult.output, sample.expectedOutput, sample.numericAbsoluteTolerance,
          sample.unorderedLines, sample.ignoreFinalSpace, sample.ignoreEmptyArtifact, sample.numericRelativeTolerance,
          sample.normalizeHorizontalSpace, sample.compareListTokens)
      : displayComparable(runResult.output, language) === displayComparable(sample.expectedOutput, language)
    : null;
  const stageLabel = stage ? executionLabels[stage.stage] : 'Соединяемся с сервером';
  const testCounter = stage?.total && typeof stage.completed === 'number' ? ` · ${stage.completed}/${stage.total}` : '';
  const firstFailure = testResults.find(test => !test.passed)?.testIndex;
  const resultsByIndex = new Map(testResults.map(test => [test.testIndex, test]));
  const displayedCases = testCases.length ? testCases : testResults;
  const elapsedStatus = <><span>{stageLabel}{testCounter}</span><span aria-hidden> · {waitingSeconds} с</span></>;
  const shortcut = `${isMac ? '⌘' : 'Ctrl'}+Enter`;

  const visiblePanel = effectiveInlineIO || (effectiveTouch ? mobileResult : panelOpen);
  const editingEnabled = draftReady && draftChoices.length === 0 && !sessionMismatch;
  const resultStale = submittedCode !== null && submittedCode !== code;
  const otherRecoveries = recoveries.filter(draft => draft.code !== code);
  const closeSettings = () => { if (settings.current) settings.current.open = false; };

  const actions = <>
        <button type="button" onClick={() => void handleRun()} disabled={Boolean(busy) || !editingEnabled}
          className="btn btn-secondary btn-sm" title={requiresSignIn ? 'Войти для запуска' : `Запустить (${shortcut})`}
          aria-keyshortcuts="Control+Enter Meta+Enter">
          {busy === 'run' ? <span className="button-spinner" aria-hidden /> : <Play size={15} aria-hidden />} {busy === 'run' ? 'Запуск…' : requiresSignIn ? 'Войти для запуска' : 'Запустить'}
        </button>
        <button type="button" onClick={handleSubmit} disabled={!canSubmit || Boolean(busy) || !editingEnabled}
          title={!canSubmit ? 'Автопроверка пока недоступна' : undefined}
          className="btn btn-primary btn-sm">
          {busy === 'submit' && <span className="button-spinner" aria-hidden />}{busy === 'submit' ? 'Проверка…' : requiresSignIn && canSubmit ? 'Войти и продолжить' : 'Проверить'}
        </button>
  </>;

  return (
    <dialog open ref={workspace} role={fullscreen ? 'dialog' : 'group'}
      className={`${s.editor} ${fullscreen ? s.fullscreen : ''} ${effectiveInlineIO ? s.inlineIO : ''} ${className}`}
      style={{ '--panel-height': panelHeight + '%' } as CSSProperties}
      aria-label="Рабочая область кода"
      aria-modal={fullscreen || undefined}
      onCancel={event => { event.preventDefault(); setFullscreen(false); }}
      onKeyDown={event => {
        if (fullscreen && event.key === 'Tab' && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
            'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]',
          )).filter(control => control.tabIndex >= 0 && !control.matches(':disabled')
            && !control.closest('[inert], [hidden], [aria-hidden="true"]')
            && control.getClientRects().length > 0 && getComputedStyle(control).visibility === 'visible');
          controls.sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity));
          const first = controls[0];
          const last = controls[controls.length - 1];
          const boundary = event.shiftKey ? first : last;
          const destination = event.shiftKey ? last : first;
          if (destination && document.activeElement === boundary) {
            event.preventDefault();
            destination.focus();
          }
        }
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.repeat) {
          event.preventDefault();
          runRef.current();
        }
      }}
    >
      <div className={s.toolbar}>
        <span className={s.file}>{language === 'python' ? 'main.py' : 'main.cpp'}</span>
        {!effectiveInlineIO && actions}
        {fullscreen && <button type="button" className="icon-btn" aria-label="Выйти из полноэкранного режима"
          onClick={() => setFullscreen(false)}><Minimize2 size={18} aria-hidden /></button>}
        <details ref={settings} className={`${s.settings} motion-popover`}>
          <summary className="icon-btn" aria-label="Настройки редактора"><MoreHorizontal size={18} /></summary>
          <div className={s.menu}>
            <button type="button" onClick={() => { void handleCopy(); closeSettings(); }}><Copy size={15} /> Копировать код</button>
            <button type="button" onClick={() => { closeSettings(); if (window.confirm('Вернуть начальный шаблон кода?')) updateCode(template); }}>
              <RotateCcw size={15} /> Вернуть шаблон
            </button>
            <button type="button" onClick={() => { closeSettings(); showPanel('input'); }}>Входные данные</button>
            {!touchEditor && <button type="button" onClick={() => {
              if (!fullscreen) fullscreenReturn.current = settings.current?.querySelector('summary') ?? null;
              closeSettings(); setFullscreen(value => !value);
            }}>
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

      {sessionMismatch && <p className={s.storageNotice} role="alert">Аккаунт изменился в другой вкладке. Код сохранён отдельно. Обновите страницу, чтобы продолжить в текущем аккаунте.</p>}
      {authRequired && <button type="button" className="btn btn-primary btn-sm" onClick={signInAndContinue}>Войти и продолжить с кодом</button>}
      {draftChoices.length > 0 && <section className={s.draftNotice} aria-label="Выбор версии кода">
        <strong>Найдены разные версии кода</strong>
        <p>Выберите, с какой продолжить. Остальные черновики останутся в сохранённых версиях.</p>
        <details>
          <summary>{userCode !== null ? 'Последняя отправка' : 'Начальный шаблон'}</summary>
          <pre>{serverVersion.current.code ?? template}</pre>
        </details>
        <button type="button" className="btn btn-secondary btn-sm"
          onClick={() => chooseDraft(serverVersion.current.code ?? template)}>
          {userCode !== null ? 'Оставить последнюю отправку' : 'Оставить начальный шаблон'}
        </button>
        {draftChoices.map(choice => <div key={choice.kind}>
          <details>
            <summary>{choice.kind === 'guest' ? 'Черновик перед входом' : choice.kind === 'tab' ? 'Код из этой вкладки' : 'Сохранённый код из другой вкладки'}</summary>
            <pre>{choice.draft.code || '(пустой код)'}</pre>
          </details>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => chooseDraft(choice.draft.code, choice.draft)}>
            {choice.kind === 'guest' ? 'Продолжить черновик перед входом' : choice.kind === 'tab' ? 'Оставить код этой вкладки' : 'Восстановить черновик'}
          </button>
        </div>)}
      </section>}
      {storageNotice && <p className={s.storageNotice} role="alert">{storageNotice}</p>}
      {otherRecoveries.length > 0 && draftChoices.length === 0 && <details className={s.recovery}>
        <summary>Другие сохранённые версии ({otherRecoveries.length})</summary>
        {otherRecoveries.map((draft, index) => <div key={index}>
          <pre>{draft.code || '(пустой код)'}</pre>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => chooseDraft(draft.code, draft)}>Восстановить версию {index + 1}</button>
        </div>)}
      </details>}

      <div className={s.editorBody} hidden={!effectiveInlineIO && effectiveTouch && mobileResult}>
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
              disabled={!editingEnabled} value={code} onChange={event => updateCode(event.target.value)} />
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
              fontFamily: mono.style.fontFamily,
              fontLigatures: true, minimap: { enabled: false }, scrollBeyondLastLine: false,
              automaticLayout: true, tabSize: 4, insertSpaces: true, lineNumbers: 'on',
              renderLineHighlight: 'line', padding: { top: 14, bottom: 14 }, wordWrap: 'off',
              glyphMargin: false, folding: true, smoothScrolling: true, readOnly: !editingEnabled,
            }} />
        )}
      </div>

      {effectiveTouch && !effectiveInlineIO && !mobileResult && <button type="button" className={s.mobileInput}
        onClick={() => showPanel('input')}>Ввод <span>{usingSample ? `Пример ${sampleIdx + 1}` : 'Свой ввод'}</span></button>}
      {!effectiveTouch && !effectiveInlineIO && panelOpen && <ResizeHandle orientation="horizontal" label="Высота нижней панели"
        className={s.divider} value={panelHeight} min={22} max={68} onChange={setPanelHeight}
        onReset={() => setPanelHeight(32)} valueAt={(_x, y) => {
          const box = workspace.current?.getBoundingClientRect();
          return box ? (box.bottom - y) / box.height * 100 : panelHeight;
        }} />}
      <div hidden={!effectiveInlineIO && effectiveTouch && !mobileResult}
        className={`${s.bottom} ${visiblePanel ? s.expanded : ''}`}>
        <div className={s.tabs}>
          <div role="group" aria-label="Нижняя панель">
            {PANELS.map(({ id, label }) => <button key={id} type="button" aria-pressed={visiblePanel && panel === id}
              onClick={() => showPanel(id)}>{id === 'tests' && testCases.length ? `Тесты (${testCases.length})` : label}</button>)}
          </div>
          {!effectiveTouch && <button type="button" className="icon-btn" aria-expanded={panelOpen}
            aria-label={panelOpen ? 'Свернуть нижнюю панель' : 'Развернуть нижнюю панель'}
            onClick={() => setPanelOpen(value => !value)}>
            {panelOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>}
        </div>
        <div className={s.panelScroll} hidden={!visiblePanel}>
        <section className={s.panel} aria-label="Ввод" hidden={!effectiveInlineIO && panel !== 'input'}>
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

        <section className={s.panel} aria-label="Консоль" hidden={!effectiveInlineIO && panel !== 'console'}>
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
            {pythonHelp && <p className="alert" role="note">{pythonHelp}</p>}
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
        <div className={s.resultsHead} data-accepted={!resultStale && submitStatus === 'ACCEPTED' || undefined}
          data-rejected={!resultStale && Boolean(submitStatus && submitStatus !== 'ACCEPTED' && submitStatus !== 'SAMPLES_PASSED' && submitStatus !== 'AUTH_REQUIRED' && submitStatus !== 'PENDING') || undefined}
          data-stale={resultStale || undefined}>
          <span role="status" aria-live="polite">
            {!resultStale && submitStatus === 'ACCEPTED' && <CheckCircle2 size={17} aria-hidden />}
            {busy === 'submit' ? elapsedStatus : resultStale ? 'Код изменён после проверки' : submitStatus === 'ACCEPTED'
              ? `Принято${scoreAchieved !== null ? ` · +${scoreAchieved}` : ''}`
              : submitStatus === 'AUTH_REQUIRED' ? 'Войдите, чтобы проверить и сохранить результат.'
              : submitStatus === 'NEEDS_REVISION' ? 'Зачёт аннулирован · баллы не начислены'
              : submitStatus === 'PENDING' ? 'Отправлено на проверку преподавателю'
               : submitStatus === 'NETWORK_ERROR' ? 'Проверка недоступна'
                : submitStatus === 'SAMPLES_PASSED' ? 'Открытые тесты пройдены'
                : submitStatus ? failureLabel(submitStatus) : 'Данные проверки доступны до отправки кода.'}
            {!resultStale && testCounts && ` · Пройдено тестов: ${testCounts.passed} из ${testCounts.total}`}
          </span>
          {resultStale && <p>{busy === 'submit' ? 'Проверяется предыдущая версия кода' : 'Результаты ниже относятся к предыдущей версии. Проверьте текущий код ещё раз.'}</p>}
          {submitStatus === 'AUTH_REQUIRED' && <button type="button" className="btn btn-primary btn-sm" onClick={signInAndContinue}>Войти и продолжить</button>}
        </div>
        <div className={s.resultBody}>
          {submitCompiler && <pre className={s.diagnostic}>{submitCompiler}</pre>}
          {displayedCases.map((item, index) => {
            const preview = 'expectedOutput' in item ? item : undefined;
            const number = 'testIndex' in item ? item.testIndex : index + 1;
            const result = resultsByIndex.get(number);
            const tone = result ? result.passed ? 'success' : 'error' : undefined;
            return <details key={number + ':' + (testCounts !== null)} className={s.test}
              data-tone={tone} open={number === firstFailure ? true : undefined}>
              <summary className={s.testHead}>
                <ChevronDown size={15} aria-hidden />
                <b>Тест №{number}</b>
                <span>{result ? result.passed ? 'Пройден' : 'Не пройден' : testCounts ? 'Не выполнен' : 'Данные теста'}
                  {result && ` · ${result.executionTimeMs} мс`}</span>
              </summary>
              {(preview || !result?.isHidden) && <div className={s.testDetails}>
                {result && !result.passed && <p className={s.testFailure}>{failureLabel(result.failureType)}</p>}
                <div className={s.testGrid}>
                  <div><span>{preview?.inputLabel ?? 'Входные данные'}</span><pre>{(result?.input ?? preview?.input) || '(пусто)'}</pre></div>
                  <div><span>{preview?.resultFile ? 'Ожидаемый файл ' + preview.resultFile : 'Ожидаемый результат'}</span>
                    <pre>{(result?.expected ?? preview?.expectedDisplay ?? preview?.expectedOutput) || '(пусто)'}</pre></div>
                  {result && <div><span>Ваш результат</span><pre>{result.actual || '(пусто)'}</pre></div>}
                </div>
                {result?.error && <pre className={s.diagnostic}>{result.error}</pre>}
                {preview?.requirements?.map(requirement => <p key={requirement}>Требование к коду: {requirement}</p>)}
                {preview?.fixtures?.map(file => <details className={s.testFile} key={file.name}>
                  <summary>Входной файл {file.name}</summary><pre>{file.content || '(пусто)'}</pre>
                </details>)}
              </div>}
            </details>;
          })}
        </div>
      </section>
      {effectiveInlineIO && <div className={s.inlineActions}>{actions}</div>}
      </div>
      </div>
    </dialog>
  );
}
