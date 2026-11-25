'use client';

import { useState, useMemo } from 'react';
import { Check, Search } from 'lucide-react';
import StudentDetailModal from '@/components/StudentDetailModal';
import { initials } from '@/lib/format';
import s from './HomeworkMatrix.module.css';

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
  const [selectedWeek, setSelectedWeek] = useState<number>(1); // 0 = все недели
  const [profile, setProfile] = useState<{ studentId: string; lessonId?: string } | null>(null);

  const allLessons: LessonHeader[] = useMemo(() => {
    if (lessons && lessons.length > 0) return lessons;
    if (assignments && assignments.length > 0) {
      return assignments.map((a) => ({
        id: a.id,
        weekNumber: a.weekNumber,
        moduleTitle: `Раздел ${a.weekNumber}`,
        title: a.title,
        totalSteps: 16,
      }));
    }
    return [];
  }, [lessons, assignments]);

  const filteredLessons = useMemo(
    () => (selectedWeek === 0 ? allLessons : allLessons.filter((l) => l.weekNumber === selectedWeek)),
    [allLessons, selectedWeek]
  );

  const filteredMatrix = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return matrix.filter((row) => row.student.name.toLowerCase().includes(q) || row.student.email.toLowerCase().includes(q));
  }, [matrix, searchQuery]);

  const renderCell = (cell: StudentLessonCell | undefined, studentId: string, lessonId: string) => {
    const open = () => setProfile({ studentId, lessonId });
    const lessonCompleted = cell?.isCompleted || cell?.status === 'COMPLETED';

    if (!cell || (!lessonCompleted && cell.completedSteps === 0)) {
      return <button type="button" onClick={open} className={`${s.cell} ${s.cellEmpty}`} title="Не начат">—</button>;
    }

    const { completedSteps, totalSteps } = cell;
    const allCurrentStepsDone = totalSteps > 0 && completedSteps === totalSteps;
    const previousCompletion = lessonCompleted && !allCurrentStepsDone;
    const currentProgress = `Текущие шаги: ${completedSteps} из ${totalSteps}`;
    const description = allCurrentStepsDone
      ? `Урок пройден. ${currentProgress}`
      : previousCompletion
        ? `Урок пройден ранее. ${currentProgress}`
        : `${currentProgress}. Следующий шаг: ${cell.stoppedAt}`;

    return (
      <button
        type="button"
        onClick={open}
        className={`${s.cell} ${allCurrentStepsDone ? s.cellDone : s.cellProgress}`}
        title={description}
        aria-label={description}
      >
        {(allCurrentStepsDone || previousCompletion) && <Check aria-hidden="true" size={14} strokeWidth={3} />}
        {completedSteps}/{totalSteps}
      </button>
    );
  };

  return (
    <div className={s.wrap}>
      <div className={s.toolbar}>
        <div className="segmented">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((w) => (
            <button key={w} type="button" className={selectedWeek === w ? 'active' : ''} onClick={() => setSelectedWeek(w)}>
              Раздел {w}
            </button>
          ))}
          <button type="button" className={selectedWeek === 0 ? 'active' : ''} onClick={() => setSelectedWeek(0)}>
            Все уроки
          </button>
        </div>

        <div className={`input-icon ${s.search}`}>
          <Search />
          <input
            type="text"
            className="input input-sm"
            placeholder="Поиск студента"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="card table-wrap">
        <table className={s.table}>
          <thead>
            <tr>
              <th className={s.stickyCol}>Студент</th>
              {filteredLessons.map((les) => (
                <th key={les.id} className={s.lessonCol} title={les.title}>
                  <small>{les.moduleTitle}</small>
                  <span>{les.title}</span>
                </th>
              ))}
              <th className={s.totalCol}>Итого</th>
            </tr>
          </thead>
          <tbody>
            {filteredMatrix.length > 0 ? (
              filteredMatrix.map((row) => (
                <tr key={row.student.id}>
                  <td className={s.stickyCol}>
                    <button className={s.student} onClick={() => setProfile({ studentId: row.student.id })}>
                      <span className="avatar">
                        {row.student.avatar ? <img src={row.student.avatar} alt="" /> : initials(row.student.name)}
                      </span>
                      <span>
                        <b>{row.student.name}</b>
                        <small>{row.student.email}</small>
                      </span>
                    </button>
                  </td>
                  {filteredLessons.map((les) => (
                    <td key={les.id} className={s.cellTd}>{renderCell(row.lessons[les.id], row.student.id, les.id)}</td>
                  ))}
                  <td className={s.totalCol}>
                    <b className="num">{row.completedLessons}/{row.totalLessonsCount}</b>
                    <small>{row.overallPercent}%</small>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={filteredLessons.length + 2} className="empty">Студенты не найдены.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className={s.legend}>
        <span><i className={s.cellDone} /> урок пройден</span>
        <span><i className={s.cellProgress} /> прогресс по текущим шагам</span>
        <span><Check aria-hidden="true" size={14} /> урок уже засчитан, даже если добавились новые шаги</span>
        <span><i className={s.cellEmpty} /> не начат</span>
        <span className="subtle">Нажмите на ячейку, чтобы открыть шаги и код студента</span>
      </div>

      {profile && (
        <StudentDetailModal
          studentId={profile.studentId}
          initialLessonId={profile.lessonId}
          onClose={() => setProfile(null)}
        />
      )}
    </div>
  );
}
