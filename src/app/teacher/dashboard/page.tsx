'use client';

import StudyMetrics from '@/components/StudyMetrics';
import { studyPercent, type StudyCounts } from '@/lib/study-metrics';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Copy, UsersRound } from 'lucide-react';
import StudentDetailModal from '@/components/StudentDetailModal';
import { initials } from '@/lib/format';
import { teacherActions } from '@/lib/teacher-actions';
import s from './teacher.module.css';

export default function TeacherDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const query = course ? `?course=${encodeURIComponent(course)}` : '';
    fetch(`/api/teacher/stats${query}`, { signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Не удалось загрузить успеваемость');
        setData(json);
      })
      .catch((error: Error) => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [course, attempt]);

  const code = data?.group?.code;
  const courses: { slug: string; title: string }[] = data?.courses ?? [];
  const selectedCourse = course || data?.selectedCourse || '';
  const matrixHref = selectedCourse ? `/teacher/matrix?course=${encodeURIComponent(selectedCourse)}` : '/teacher/matrix';
  const copyCode = async () => {
    if (!code || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const students: any[] = data?.studentsProgress || [];
  const lagging = students.filter((st) => st.isLagging).length;

  return (
    <div className="page">
      <div className={`page-head ${s.header}`}>
        <div>
          <span className={s.eyebrow}><UsersRound size={17} aria-hidden /> Кабинет преподавателя</span>
          <h1 className="h1">{data?.group?.name || 'Учебная группа'}</h1>
        </div>
        {code && <div className={s.invite}>
          <span>
            <small>Код для регистрации студентов</small>
            <b className="num">{code}</b>
          </span>
          <button onClick={copyCode} className="btn btn-secondary btn-sm">
            {copied ? <Check /> : <Copy />} {copied ? 'Скопировано' : 'Копировать'}
          </button>
        </div>}
      </div>

      <nav className={s.quickActions} aria-label="Действия преподавателя">
        {teacherActions.map(({ href, label }) => (
          <Link key={href} href={href} className="btn btn-secondary">{label} <ArrowRight aria-hidden /></Link>
        ))}
      </nav>

      {courses.length > 0 && (
        <div className={s.coursePicker}>
          <label htmlFor="dashboard-course">Курс</label>
          <select id="dashboard-course" className="input" value={selectedCourse} onChange={(event) => setCourse(event.target.value)}>
            {courses.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
          </select>
        </div>
      )}
      {error && <LoadError message={error} onRetry={() => setAttempt(value => value + 1)} />}
      {loading && <PageSkeleton label="Загрузка успеваемости" variant="table" />}
      {!loading && !error && <>
      <dl className={`statistics ${s.overview}`}>
        <div>
          <dt>Студентов</dt>
          <dd>{data?.totalStudents || 0}</dd>
        </div>
        <div>
          <dt>Средний прогресс по всем шагам</dt>
          <dd>{students.length ? Math.round(students.reduce((sum, student) => sum + (student.study ? studyPercent(student.study.completedAll, student.study.allSteps) : student.percent), 0) / students.length * 10) / 10 : 0}<small>%</small></dd>
        </div>
        <div>
          <dt>Решено задач</dt>
          <dd>{data?.totalSolvedTasks || 0}</dd>
        </div>
        <div>
          <dt>Зачтено доступных шагов</dt>
          <dd>{data?.totalCompletedSteps || 0}<small> / {data?.totalStudentSteps || 0}</small></dd>
        </div>
      </dl>
      {data?.study && <p className="muted">Доступно для прохождения: {data.study.availableSteps} из {data.study.allSteps} шагов · без проверки: {data.study.unavailableExercises}</p>}

      <section className={s.students}>
        <div className={s.listHead}>
          <div>
            <h2 className="h2">Студенты</h2>
            {lagging > 0 && <span className="muted">{lagging} отстают — прошли меньше 30% курса</span>}
          </div>
          <div className="row gap-8">
            <Link href={matrixHref} className="btn btn-secondary btn-sm">Матрица <ArrowRight /></Link>
            <Link href="/teacher/students" className="btn btn-ghost btn-sm">Управление</Link>
          </div>
        </div>

        {students.length > 0 ? (
          <ul className={s.list}>
            {students.map((st) => (
              <li key={st.id}>
                <button className={s.studentRow} onClick={() => setProfileId(st.id)}>
                  <span className="avatar" aria-hidden="true">{initials(st.name)}</span>
                  <span className={s.who}>
                    <b>{st.name}</b>
                    <small>{st.login}{st.isBlocked ? ' · Заблокирован' : ''}</small>
                  </span>
                  {st.isLagging && <span className={s.attention}>Отстаёт</span>}
                  <span className={s.progressCol}>
                    <span className="progress progress-thin progress-success"><span style={{ width: `${st.study ? studyPercent(st.study.completedAll, st.study.allSteps) : st.percent}%` }} /></span>
                    <StudyMetrics study={st.study} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            {code ? <>В группе пока нет студентов. Передайте им код <b className="num">{code}</b> для регистрации.</> : 'Пока нет учеников. Они появятся здесь после регистрации.'}
          </div>
        )}
      </section>
      </>}

      {profileId && <StudentDetailModal studentId={profileId} onClose={() => setProfileId(null)} />}
    </div>
  );
}
