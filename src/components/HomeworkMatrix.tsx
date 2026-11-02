'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Search,
  CheckCircle2,
  Clock,
  User,
  ChevronRight,
  ChevronDown,
  Code2,
  BookOpen,
  HelpCircle,
  X,
  FileCode,
  Copy,
  Check,
} from 'lucide-react';

interface LessonHeader {
  id: string;
  weekNumber: number;
  moduleTitle: string;
  title: string;
  totalSteps: number;
}

interface StudentLessonCell {
  lessonId: string;
  completedSteps: number;
  totalSteps: number;
  percent: number;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
  isCompleted: boolean;
  stoppedAt: string;
}

interface StudentRow {
  student: {
    id: string;
    name: string;
    email: string;
    avatar: string | null;
  };
  completedLessons: number;
  totalLessonsCount: number;
  totalCompletedSteps: number;
  overallPercent: number;
  lessons: Record<string, StudentLessonCell>;
}

interface HomeworkMatrixProps {
  lessons?: LessonHeader[];
  assignments?: any[]; // backwards compatibility
  matrix: StudentRow[];
}

export default function HomeworkMatrix({ lessons = [], assignments, matrix }: HomeworkMatrixProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWeek, setSelectedWeek] = useState<number>(1); // Default to Week 1

  // Student drawer state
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

  // Normalized lessons list
  const allLessons: LessonHeader[] = useMemo(() => {
    if (lessons && lessons.length > 0) return lessons;
    if (assignments && assignments.length > 0) {
      return assignments.map((a) => ({
        id: a.id,
        weekNumber: a.weekNumber,
        moduleTitle: `Неделя ${a.weekNumber}`,
        title: a.title,
        totalSteps: 16,
      }));
    }
    return [];
  }, [lessons, assignments]);

  // Filter lessons by selected week (0 = all weeks)
  const filteredLessons = useMemo(() => {
    if (selectedWeek === 0) return allLessons;
    return allLessons.filter((l) => l.weekNumber === selectedWeek);
  }, [allLessons, selectedWeek]);

  // Filter students by search
  const filteredMatrix = useMemo(() => {
    return matrix.filter((row) => {
      const match =
        row.student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        row.student.email.toLowerCase().includes(searchQuery.toLowerCase());
      return match;
    });
  }, [matrix, searchQuery]);

  const openStudentProfile = async (studentId: string, initialLessonId?: string) => {
    setSelectedStudentId(studentId);
    setLoadingDetail(true);
    setStudentDetail(null);
    try {
      const res = await fetch(`/api/teacher/students/${studentId}`);
      const data = await res.json();
      if (data.student) {
        setStudentDetail(data);
        if (initialLessonId) {
          setExpandedLessonId(initialLessonId);
        } else {
          const all = data.modules?.flatMap((m: any) => m.lessons) || [];
          const active = all.find((l: any) => l.status === 'IN_PROGRESS') || all[0];
          if (active) setExpandedLessonId(active.id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const renderStatusCell = (cell?: StudentLessonCell, studentId?: string, lessonId?: string) => {
    if (!cell || cell.status === 'NOT_STARTED' || cell.completedSteps === 0) {
      return (
        <button
          onClick={() => studentId && openStudentProfile(studentId, lessonId)}
          className="w-full text-center py-1.5 px-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] text-[var(--text-3)] hover:text-[var(--text)] border border-[var(--border)] transition-all font-mono text-[11px]"
          title="Не начат. Нажмите для просмотра"
        >
          0 / {cell?.totalSteps || 16}
        </button>
      );
    }

    if (cell.status === 'COMPLETED' || cell.isCompleted || cell.completedSteps >= (cell.totalSteps || 16)) {
      return (
        <button
          onClick={() => studentId && openStudentProfile(studentId, lessonId)}
          className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[rgba(22,163,74,0.12)] hover:bg-emerald-900/80 text-[var(--success)] border border-[rgba(22,163,74,0.3)] transition-all font-mono text-[11px] font-bold shadow-sm"
          title="Завершён (все этапы пройдены). Нажмите для просмотра"
        >
          <CheckCircle2 className="w-3 h-3 text-[var(--success)] shrink-0" />
          <span>{cell.totalSteps || 16}/{cell.totalSteps || 16}</span>
        </button>
      );
    }

    // IN_PROGRESS
    return (
      <button
        onClick={() => studentId && openStudentProfile(studentId, lessonId)}
        className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[rgba(217,119,6,0.12)] hover:bg-amber-900/80 text-[var(--warning)] border border-[rgba(217,119,6,0.3)] transition-all font-mono text-[11px] font-bold shadow-sm"
        title={`В процессе: ${cell.completedSteps}/${cell.totalSteps} (${cell.percent}%). Остановился на: ${cell.stoppedAt}`}
      >
        <Clock className="w-3 h-3 text-[var(--warning)] shrink-0 animate-pulse" />
        <span>{cell.completedSteps}/{cell.totalSteps}</span>
      </button>
    );
  };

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
    <div className="space-y-4">
      {/* Week Switcher Toolbar */}
      <div className="bg-[var(--surface)] border border-[var(--border)] p-2.5 rounded-xl flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          <span className="text-xs font-semibold text-[var(--text-muted)] px-2 shrink-0">
            Выбор недели:
          </span>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setSelectedWeek(w)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                selectedWeek === w
                  ? 'bg-[var(--primary)] text-[var(--text)] shadow-md'
                  : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)] border border-[var(--border)]'
              }`}
            >
              Неделя {w}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSelectedWeek(0)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              selectedWeek === 0
                ? 'bg-purple-600 text-[var(--text)] shadow-md'
                : 'bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)] border border-[var(--border)]'
            }`}
          >
            Все 24 темы
          </button>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Поиск студента..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[var(--text)] placeholder-slate-500 focus:outline-none focus:border-[#00a8e8]"
          />
        </div>
      </div>

      {/* Course Matrix Table */}
      <div className="border border-[var(--border)] rounded-xl bg-[var(--surface)] overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            {/* Header */}
            <thead>
              <tr className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--text)]">
                <th className="py-3 px-4 font-bold sticky left-0 z-20 bg-[var(--surface-2)] min-w-[200px] border-r border-[var(--border)]">
                  Студент
                </th>
                {filteredLessons.map((les) => (
                  <th
                    key={les.id}
                    className="py-3 px-3 font-semibold min-w-[130px] border-r border-[var(--border)]"
                  >
                    <div className="flex flex-col">
                      <span className="text-[var(--primary-accessible)] text-[10px] uppercase font-bold tracking-wider">
                        НЕДЕЛЯ {les.weekNumber}
                      </span>
                      <span
                        className="text-xs text-[var(--text)] truncate max-w-[140px] font-medium"
                        title={les.title}
                      >
                        {les.title}
                      </span>
                    </div>
                  </th>
                ))}
                <th className="py-3 px-4 font-bold text-center min-w-[130px]">
                  Всего пройдено
                </th>
              </tr>
            </thead>

            {/* Rows */}
            <tbody className="divide-y divide-[var(--border)]">
              {filteredMatrix.length > 0 ? (
                filteredMatrix.map((row) => (
                  <tr
                    key={row.student.id}
                    className="hover:bg-[var(--surface-hover)] transition-colors group"
                  >
                    {/* Student Name */}
                    <td className="py-2.5 px-4 sticky left-0 z-10 bg-[var(--surface)] group-hover:bg-[#141a28] border-r border-[var(--border)] transition-colors">
                      <div
                        onClick={() => openStudentProfile(row.student.id)}
                        className="flex items-center gap-2.5 cursor-pointer hover:opacity-80 transition-opacity"
                      >
                        <div className="w-7 h-7 rounded-full bg-slate-800 border border-[var(--border)] flex items-center justify-center overflow-hidden shrink-0">
                          {row.student.avatar ? (
                            <img
                              src={row.student.avatar}
                              alt={row.student.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-4 h-4 text-[var(--text-muted)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[var(--text)] truncate text-xs hover:text-[var(--primary-accessible)] transition-colors">
                            {row.student.name}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] truncate font-mono">
                            {row.student.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Lesson Status Cells */}
                    {filteredLessons.map((les) => {
                      const cell = row.lessons[les.id];
                      return (
                        <td
                          key={les.id}
                          className="py-2 px-2.5 border-r border-[var(--border)] align-middle text-center"
                        >
                          {renderStatusCell(cell, row.student.id, les.id)}
                        </td>
                      );
                    })}

                    {/* Total Completed Progress */}
                    <td className="py-2.5 px-4 text-center align-middle font-mono">
                      <span className="font-bold text-[var(--text)]">
                        {row.completedLessons} / {row.totalLessonsCount || 24} тем
                      </span>
                      <span className="text-[10px] text-[var(--success)] font-semibold block">
                        {row.overallPercent}% ({row.totalCompletedSteps} этапов)
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={filteredLessons.length + 2}
                    className="py-8 text-center text-[var(--text-3)] text-xs"
                  >
                    Студенты не найдены.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* STUDENT PROGRESS INSPECTION MODAL */}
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
    </div>
  );
}