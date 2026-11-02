'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Sparkles,
  CheckCircle2,
  Grid3X3,
  Users,
  Code2,
} from 'lucide-react';

export default function TeacherAssignmentsRedirectPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-8">
      {/* Informational Banner */}
      <div className="bg-[var(--surface)] border border-[#00a8e8]/30 rounded-2xl p-8 space-y-6 text-center sm:text-left relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[var(--primary)]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-dim)] border border-[#00a8e8]/20 text-[var(--primary-accessible)] text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Новая концепция самостоятельного обучения</span>
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--text)]">
            Все практические задачи перенесены внутрь уроков
          </h1>
          <p className="text-sm text-[var(--text)] max-w-2xl leading-relaxed">
            Раздельный раздел «Домашнее задание» упразднён. Все задачи теперь интегрированы прямо в структуру 24 интерактивных тем (в среднем 11 практических задач с автоматической проверкой тестами в каждом уроке).
          </p>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-[var(--surface-2)] border border-[var(--border)] p-4 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-[var(--success)] font-semibold text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>384 этапа обучения</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Каждая задача — отдельный шаг с тестами и онлайн-компилятором C++.
            </p>
          </div>

          <div className="bg-[var(--surface-2)] border border-[var(--border)] p-4 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-[var(--primary-accessible)] font-semibold text-xs">
              <Grid3X3 className="w-4 h-4" />
              <span>Сводная матрица</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Контроль прогресса студентов по всем 24 темам в одной таблице.
            </p>
          </div>

          <div className="bg-[var(--surface-2)] border border-[var(--border)] p-4 rounded-xl space-y-1.5">
            <div className="flex items-center gap-2 text-purple-400 font-semibold text-xs">
              <Code2 className="w-4 h-4" />
              <span>Просмотр кода</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              В профиле студента можно просмотреть код каждого отправленного решения.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
          <Link
            href="/teacher/matrix"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--primary)] hover:bg-[#0096d2] text-[var(--text)] text-xs font-bold transition-all shadow-lg shadow-[#00a8e8]/20"
          >
            <Grid3X3 className="w-4 h-4" />
            <span>Перейти в сводную матрицу</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/teacher/students"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-[var(--surface-hover)] text-[var(--text)] text-xs font-semibold transition-all border border-[var(--border)]"
          >
            <Users className="w-4 h-4" />
            <span>Студенты и проверка кода</span>
          </Link>

          <Link
            href="/student/course"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] text-[var(--text)] text-xs font-semibold transition-all border border-[var(--border)]"
          >
            <BookOpen className="w-4 h-4" />
            <span>24 темы курса</span>
          </Link>
        </div>
      </div>
    </div>
  );
}