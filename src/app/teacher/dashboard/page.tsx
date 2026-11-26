'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Check, CheckCircle2, Copy, Layers, Users } from 'lucide-react';
import StudentDetailModal from '@/components/StudentDetailModal';
import { initials } from '@/lib/format';
import s from './teacher.module.css';

export default function TeacherDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [course, setCourse] = useState('');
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
  }, [course]);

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
      <div className="page-head">
        <div>
          <span className="eyebrow"><span className="tag tag-violet">Панель преподавателя</span></span>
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

      {courses.length > 0 && (
        <div style={{ display: 'inline-grid', gap: 6, marginBottom: 16 }}>
          <label htmlFor="dashboard-course">Курс</label>
          <select id="dashboard-course" className="input" value={selectedCourse} onChange={(event) => setCourse(event.target.value)}>
            {courses.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
          </select>
        </div>
      )}
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {loading && <div className="loading-screen" role="status" aria-label="Загрузка успеваемости"><div className="spinner" /></div>}
      {!loading && !error && <>
      <div className={`card ${s.stats}`}>
        <div>
          <span className="icon-tile tile-violet"><Users /></span>
          <span className="stat-label">Студентов</span>
          <span className="stat-value">{data?.totalStudents || 0}</span>
        </div>
        <div>
          <span className="icon-tile tile-mint"><BookOpen /></span>
          <span className="stat-label">Средний прогресс</span>
          <span className="stat-value">{data?.avgProgress || 0}<small>%</small></span>
        </div>
        <div>
          <span className="icon-tile"><CheckCircle2 /></span>
          <span className="stat-label">Решено задач</span>
          <span className="stat-value">{data?.totalSolvedTasks || 0}</span>
        </div>
        <div>
          <span className="icon-tile tile-sun"><Layers /></span>
          <span className="stat-label">Пройдено этапов</span>
          <span className="stat-value">{data?.totalCompletedSteps || 0}<small> / {data?.totalStudentSteps || 0}</small></span>
        </div>
      </div>

      <section className="card">
        <div className={`card-pad ${s.listHead}`}>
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
                  <span className="avatar">{st.avatar ? <img src={st.avatar} alt="" /> : initials(st.name)}</span>
                  <span className={s.who}>
                    <b>{st.name}</b>
                    <small>{st.email}</small>
                  </span>
                  {st.isLagging && <span className="tag tag-warning">Отстаёт</span>}
                  <span className={s.progressCol}>
                    <span className="progress progress-thin progress-success"><span style={{ width: `${st.percent}%` }} /></span>
                    <small><b className="num">{st.completedLessons}</b> из {data?.totalLessons ?? 0} уроков · {st.percent}%</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            {code ? <>В группе пока нет студентов. Передайте им код <b className="num">{code}</b> для регистрации.</> : 'Учебная группа пока не создана.'}
          </div>
        )}
      </section>
      </>}

      {profileId && <StudentDetailModal studentId={profileId} onClose={() => setProfileId(null)} />}
    </div>
  );
}
