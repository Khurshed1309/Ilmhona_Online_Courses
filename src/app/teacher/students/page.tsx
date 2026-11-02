'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  Search,
  Copy,
  Check,
  Trash2,
  ArrowLeft,
  User,
  ChevronDown,
  ChevronRight,
  Code2,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  FileCode,
  X,
  ExternalLink,
  BookOpen,
  Sparkles,
  BarChart3,
  Award,
} from 'lucide-react';

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [group, setGroup] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  // New Student Modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('student123');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Student Profile Drawer / Inspection Modal
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentDetail, setStudentDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);

  // Code inspection modal
  const [viewingCode, setViewingCode] = useState<{
    studentName: string;
    stepTitle: string;
    code: string;
    status: string;
    score: number;
    executionTimeMs?: number;
    submittedAt?: string;
  } | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);

  const fetchStudents = async () => {
    try {
      const res = await fetch('/api/teacher/students');
      const data = await res.json();
      if (data.students) {
        setStudents(data.students);
        setGroup(data.group);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const openStudentProfile = async (studentId: string) => {
    setSelectedStudentId(studentId);
    setLoadingDetail(true);
    setStudentDetail(null);
    try {
      const res = await fetch(`/api/teacher/students/${studentId}`);
      const data = await res.json();
      if (data.student) {
        setStudentDetail(data);
        // Expand the first incomplete lesson by default
        const allLessons = data.modules?.flatMap((m: any) => m.lessons) || [];
        const activeLesson = allLessons.find((l: any) => l.status === 'IN_PROGRESS') || allLessons[0];
        if (activeLesson) {
          setExpandedLessonId(activeLesson.id);
        }
      }
    } catch (err) {
      console.error('Failed to load student details:', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCopyInvite = () => {
    if (group?.code) {
      navigator.clipboard.writeText(group.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdding(true);
    setAddError(null);

    try {
      const res = await fetch('/api/teacher/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setAddError(data.error || 'Ошибка при добавлении студента');
        setIsAdding(false);
        return;
      }

      setNewName('');
      setNewEmail('');
      setIsAddOpen(false);
      fetchStudents();
    } catch (err: any) {
      setAddError(err.message);
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveStudent = async (studentId: string, studentName: string) => {
    if (!confirm(`Исключить студента ${studentName} из группы?`)) return;

    try {
      await fetch(`/api/teacher/students?id=${studentId}`, {
        method: 'DELETE',
      });
      fetchStudents();
      if (selectedStudentId === studentId) {
        setSelectedStudentId(null);
        setStudentDetail(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'THEORY':
        return <BookOpen className="w-3.5 h-3.5 text-blue-400" />;
      case 'CODE_PRACTICE':
        return <Code2 className="w-3.5 h-3.5 text-[var(--success)]" />;
      case 'QUIZ':
        return <HelpCircle className="w-3.5 h-3.5 text-purple-400" />;
      default:
        return <BookOpen className="w-3.5 h-3.5 text-[var(--text-muted)]" />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href="/teacher/dashboard"
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] flex items-center gap-1 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Назад в кабинет
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-semibold text-purple-400">
              Студенты и прогресс
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text)] flex items-center gap-2.5">
            <Users className="w-6 h-6 text-purple-400" />
            Студенты группы Ilmhona
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Список студентов курса «C++ для начинающих», детализация прогресса по 384 этапам и проверка решений.
          </p>
        </div>

        <button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] hover:bg-[#0096d2] text-[var(--text)] shadow-sm transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>Добавить студента</span>
        </button>
      </div>

      {/* Invite Code Banner */}
      <div className="bg-[var(--surface)] border border-[#00a8e8]/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[11px] font-bold text-[var(--primary-accessible)] uppercase tracking-wider">
            Код приглашения в группу
          </span>
          <p className="text-xs text-[var(--text)]">
            Передайте этот код новым студентам для автоматического зачисления в группу Ilmhona при регистрации:
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[#00a8e8]/40 text-[var(--primary-accessible)] font-mono font-bold text-sm tracking-wider">
            {group?.code || 'CPP2026'}
          </div>
          <button
            onClick={handleCopyInvite}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-[var(--surface-hover)] text-[var(--text)] transition-colors"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Скопировано' : 'Копировать'}</span>
          </button>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Поиск по имени или email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[var(--text)] placeholder-slate-500 focus:outline-none focus:border-[#00a8e8]"
        />
      </div>

      {/* Students Table */}
      <div className="border border-[var(--border)] rounded-xl bg-[var(--surface)] overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--text)]">
                <th className="py-3 px-4 font-semibold">Студент</th>
                <th className="py-3 px-4 font-semibold">Прогресс по этапам (384)</th>
                <th className="py-3 px-4 font-semibold text-center">Пройдено тем</th>
                <th className="py-3 px-4 font-semibold text-center">Решено задач</th>
                <th className="py-3 px-4 font-semibold text-right">Действия</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.length > 0 ? (
                filtered.map((st) => (
                  <tr key={st.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-800 border border-[var(--border)] flex items-center justify-center overflow-hidden shrink-0">
                          {st.avatar ? (
                            <img src={st.avatar} alt={st.name} className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4 text-[var(--text-muted)]" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-[var(--text)]">{st.name}</p>
                          <p className="text-[11px] text-[var(--text-muted)] font-mono">{st.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 min-w-[200px]">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-[var(--text)]">
                            {st.completedSteps ?? st.completedLessons} / {st.totalSteps ?? 384} этапов
                          </span>
                          <span
                            className={
                              st.progressPercent >= 80
                                ? 'text-[var(--success)] font-bold'
                                : st.progressPercent >= 50
                                ? 'text-[var(--warning)] font-bold'
                                : 'text-[var(--text-muted)] font-bold'
                            }
                          >
                            {st.progressPercent}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${st.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-center font-mono font-bold text-[var(--text)]">
                      {st.completedLessons} / {st.totalLessons ?? 24}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="font-mono font-bold text-[var(--success)]">
                        {st.acceptedSubmissions}
                      </span>
                      <span className="text-[10px] text-[var(--text-3)] block">
                        из {st.totalSubmissions} отправок
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openStudentProfile(st.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--primary)]/15 hover:bg-[var(--primary)] text-[var(--primary-accessible)] hover:text-[var(--text)] border border-[#00a8e8]/30 transition-all flex items-center gap-1"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          <span>Профиль</span>
                        </button>
                        <button
                          onClick={() => handleRemoveStudent(st.id, st.name)}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Исключить студента"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--text-3)] text-xs">
                    Студенты не найдены.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* STUDENT PROFILE & PROGRESS INSPECTION MODAL */}
      {selectedStudentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/50 backdrop-blur-md overflow-y-auto">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl w-full max-w-5xl my-auto max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-2)] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-800 border border-[var(--border)] flex items-center justify-center overflow-hidden shrink-0">
                  {studentDetail?.student?.avatar ? (
                    <img
                      src={studentDetail.student.avatar}
                      alt={studentDetail.student.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 text-[var(--text-muted)]" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
                    {studentDetail?.student?.name || 'Загрузка...'}
                    <span className="text-[10px] px-2 py-0.5 rounded font-mono font-medium bg-[var(--accent-dim)] text-[var(--primary-accessible)] border border-[#00a8e8]/30">
                      Студент
                    </span>
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] font-mono">
                    {studentDetail?.student?.email}
                  </p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSelectedStudentId(null);
                  setStudentDetail(null);
                }}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1">
              {loadingDetail ? (
                <div className="flex items-center justify-center py-20">
                  <div className="w-8 h-8 border-4 border-[#00a8e8]/20 border-t-[#00a8e8] rounded-full animate-spin" />
                </div>
              ) : studentDetail ? (
                <>
                  {/* Progress Stats Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-[var(--surface-2)] border border-[var(--border)] p-3.5 rounded-xl space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)] block font-medium">Общий прогресс</span>
                      <div className="text-xl font-extrabold text-[var(--success)]">
                        {studentDetail.student.overallPercent}%
                      </div>
                      <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${studentDetail.student.overallPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-[var(--surface-2)] border border-[var(--border)] p-3.5 rounded-xl space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)] block font-medium">Завершено тем</span>
                      <div className="text-xl font-extrabold text-[var(--text)]">
                        {studentDetail.student.completedLessonsCount}
                        <span className="text-xs text-[var(--text-3)] font-normal"> / {studentDetail.student.totalLessonsCount}</span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)] block">тем курса</span>
                    </div>

                    <div className="bg-[var(--surface-2)] border border-[var(--border)] p-3.5 rounded-xl space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)] block font-medium">Пройдено этапов</span>
                      <div className="text-xl font-extrabold text-[var(--primary-accessible)]">
                        {studentDetail.student.totalStepsDone}
                        <span className="text-xs text-[var(--text-3)] font-normal"> / 384</span>
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)] block">интерактивных шагов</span>
                    </div>

                    <div className="bg-[var(--surface-2)] border border-[var(--border)] p-3.5 rounded-xl space-y-1">
                      <span className="text-[11px] text-[var(--text-muted)] block font-medium">Решено C++ задач</span>
                      <div className="text-xl font-extrabold text-purple-400">
                        {studentDetail.student.totalSolvedTasksCount}
                      </div>
                      <span className="text-[10px] text-[var(--text-muted)] block">тестов компилятора пройдено</span>
                    </div>
                  </div>

                  {/* Modules & Lessons Inspection Accordion */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-[var(--text)] flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-[var(--primary-accessible)]" />
                        Прохождение по темам (24 темы, 8 недель)
                      </h3>
                      <span className="text-xs text-[var(--text-muted)]">
                        Нажмите на тему для раскрытия списка этапов и кода студента
                      </span>
                    </div>

                    <div className="space-y-3">
                      {studentDetail.modules?.map((mod: any) => (
                        <div
                          key={mod.id}
                          className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden"
                        >
                          {/* Module Header */}
                          <div className="px-4 py-2.5 bg-[var(--surface-2)] border-b border-[var(--border)] flex items-center justify-between text-xs">
                            <span className="font-bold text-[var(--primary-accessible)] uppercase tracking-wider text-[11px]">
                              Неделя {mod.weekNumber}: {mod.title}
                            </span>
                            <span className="text-[var(--text-muted)] text-[11px]">
                              {mod.lessons.length} тем(ы)
                            </span>
                          </div>

                          {/* Lessons in module */}
                          <div className="divide-y divide-[var(--border)]">
                            {mod.lessons.map((les: any) => {
                              const isExpanded = expandedLessonId === les.id;
                              return (
                                <div key={les.id} className="transition-colors">
                                  {/* Lesson Row */}
                                  <div
                                    onClick={() => setExpandedLessonId(isExpanded ? null : les.id)}
                                    className="p-3.5 hover:bg-[var(--surface-hover)] cursor-pointer flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <div className="shrink-0">
                                        {isExpanded ? (
                                          <ChevronDown className="w-4 h-4 text-[var(--primary-accessible)]" />
                                        ) : (
                                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="font-semibold text-[var(--text)] truncate">
                                          {les.title}
                                        </p>
                                        <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                                          <span>
                                            Пройдено: {les.completedSteps} / {les.totalSteps} этапов
                                          </span>
                                          {les.stoppedAtStep && les.status === 'IN_PROGRESS' && (
                                            <span className="text-[var(--warning)] font-medium truncate">
                                              • Остановился на: {les.stoppedAtStep}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Status & Mini Stepper */}
                                    <div className="flex items-center gap-3 shrink-0">
                                      {/* Mini Stepper Dots */}
                                      <div className="hidden md:flex items-center gap-1">
                                        {les.steps.map((st: any) => (
                                          <div
                                            key={st.id}
                                            className={`w-2.5 h-2.5 rounded-sm transition-colors ${
                                              st.isCompleted
                                                ? 'bg-emerald-500'
                                                : st.title === les.stoppedAtStep
                                                ? 'bg-amber-400 ring-2 ring-amber-400/30'
                                                : 'bg-slate-700'
                                            }`}
                                            title={`Этап ${st.orderIndex}: ${st.title} (${st.isCompleted ? 'Пройдено' : 'Не пройдено'})`}
                                          />
                                        ))}
                                      </div>

                                      {/* Badge */}
                                      {les.status === 'COMPLETED' ? (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[rgba(22,163,74,0.12)] text-[var(--success)] border border-[rgba(22,163,74,0.3)]">
                                          Завершён (100%)
                                        </span>
                                      ) : les.status === 'IN_PROGRESS' ? (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[rgba(217,119,6,0.12)] text-[var(--warning)] border border-[rgba(217,119,6,0.3)]">
                                          В процессе ({les.percent}%)
                                        </span>
                                      ) : (
                                        <span className="px-2.5 py-1 rounded-full text-[10px] font-medium bg-slate-800 text-[var(--text-muted)] border border-[var(--border)]">
                                          Не начат
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Expanded Steps List */}
                                  {isExpanded && (
                                    <div className="bg-[var(--surface-2)] px-5 py-3 border-t border-[var(--border)] space-y-2">
                                      <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                                        Интерактивные этапы темы ({les.steps.length} шагов):
                                      </p>
                                      <div className="grid grid-cols-1 gap-2">
                                        {les.steps.map((step: any) => (
                                          <div
                                            key={step.id}
                                            className={`p-2.5 rounded-lg border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                                              step.isCompleted
                                                ? 'bg-[rgba(22,163,74,0.12)] border-[rgba(22,163,74,0.3)] text-[var(--text)]'
                                                : step.title === les.stoppedAtStep
                                                ? 'bg-[rgba(217,119,6,0.12)] border-[rgba(217,119,6,0.3)] text-[var(--warning)]'
                                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                              <span className="font-mono text-[10px] font-bold text-[var(--text-3)] shrink-0">
                                                #{step.orderIndex}
                                              </span>
                                              <div className="shrink-0">
                                                {getStepIcon(step.stepType)}
                                              </div>
                                              <div className="min-w-0">
                                                <span className="font-medium text-[var(--text)] truncate block">
                                                  {step.title}
                                                </span>
                                                <span className="text-[10px] text-[var(--text-muted)] block">
                                                  {step.stepType === 'THEORY'
                                                    ? 'Теория / Разбор кода'
                                                    : step.stepType === 'CODE_PRACTICE'
                                                    ? 'Практика C++ (проверка тестами)'
                                                    : 'Тест на понимание'}
                                                </span>
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                                              {/* Completion status */}
                                              {step.isCompleted ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--success)]">
                                                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--success)]" />
                                                  Пройдено
                                                </span>
                                              ) : step.title === les.stoppedAtStep ? (
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--warning)]">
                                                  <Clock className="w-3.5 h-3.5 text-[var(--warning)] animate-pulse" />
                                                  Остановился здесь
                                                </span>
                                              ) : (
                                                <span className="text-[11px] text-[var(--text-3)]">
                                                  Не пройдено
                                                </span>
                                              )}

                                              {/* View Student's Code Button for CODE_PRACTICE */}
                                              {step.stepType === 'CODE_PRACTICE' && (step.lastCode || step.latestSubmission?.code) && (
                                                <button
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setViewingCode({
                                                      studentName: studentDetail.student.name,
                                                      stepTitle: step.title,
                                                      code: step.lastCode || step.latestSubmission?.code,
                                                      status: step.latestSubmission?.status || (step.isCompleted ? 'ACCEPTED' : 'SAVED'),
                                                      score: step.score || 0,
                                                      executionTimeMs: step.latestSubmission?.executionTimeMs,
                                                      submittedAt: step.completedAt || step.latestSubmission?.createdAt,
                                                    });
                                                  }}
                                                  className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--accent-dim)] hover:bg-[var(--primary)] text-[var(--primary-accessible)] hover:text-[var(--text)] border border-[#00a8e8]/40 transition-all flex items-center gap-1"
                                                >
                                                  <FileCode className="w-3.5 h-3.5" />
                                                  <span>Код студента</span>
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-center text-xs text-[var(--text-3)] py-10">
                  Не удалось загрузить информацию о студенте.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* C++ CODE INSPECTION MODAL */}
      {viewingCode && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
          <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface)] shrink-0">
              <div className="flex items-center gap-2">
                <Code2 className="w-5 h-5 text-[var(--success)]" />
                <div>
                  <h3 className="text-sm font-bold text-[var(--text)]">
                    Решение студента: {viewingCode.studentName}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Задача: {viewingCode.stepTitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopyCode(viewingCode.code)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-[var(--surface-hover)] text-[var(--text)] flex items-center gap-1"
                >
                  {codeCopied ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{codeCopied ? 'Скопировано' : 'Копировать'}</span>
                </button>
                <button
                  onClick={() => setViewingCode(null)}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Status bar */}
            <div className="px-4 py-2 bg-[var(--surface-2)] border-b border-[var(--border)] flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="text-[var(--text-muted)]">Статус:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded ${
                    viewingCode.status === 'ACCEPTED'
                      ? 'bg-[rgba(22,163,74,0.12)] text-[var(--success)] border border-[rgba(22,163,74,0.3)]'
                      : 'bg-[rgba(217,119,6,0.12)] text-[var(--warning)] border border-[rgba(217,119,6,0.3)]'
                  }`}
                >
                  {viewingCode.status}
                </span>
                {viewingCode.executionTimeMs !== undefined && (
                  <span className="text-[var(--text-muted)]">
                    • Время: {viewingCode.executionTimeMs} ms
                  </span>
                )}
              </div>
              {viewingCode.submittedAt && (
                <span className="text-[var(--text-muted)]">
                  {new Date(viewingCode.submittedAt).toLocaleString('ru-RU')}
                </span>
              )}
            </div>

            {/* Code Body */}
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs bg-[var(--surface-3)] text-[var(--text)]">
              <pre className="whitespace-pre overflow-x-auto leading-relaxed">
                <code>{viewingCode.code}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--surface-2)]/80 backdrop-blur-sm">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[var(--text)] flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[var(--primary-accessible)]" />
              Добавление студента в группу
            </h3>

            {addError && (
              <div className="p-3 rounded-lg text-xs bg-rose-950/50 border border-rose-500/40 text-rose-300">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddStudent} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--text)] mb-1">
                  Имя и фамилия студента
                </label>
                <input
                  type="text"
                  required
                  placeholder="Фаридун Рахимов"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[#00a8e8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text)] mb-1">
                  Электронная почта
                </label>
                <input
                  type="email"
                  required
                  placeholder="student@ilmhona.org"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] focus:outline-none focus:border-[#00a8e8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text)] mb-1">
                  Пароль
                </label>
                <input
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs text-[var(--text)] font-mono focus:outline-none focus:border-[#00a8e8]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)]"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isAdding}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] hover:bg-[#0096d2] text-[var(--text)] shadow-md"
                >
                  {isAdding ? 'Добавление...' : 'Добавить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}