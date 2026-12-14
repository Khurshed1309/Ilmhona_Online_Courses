'use client';

import { lessonHref } from '@/lib/lesson-address.cjs';
import LearningRing from '@/components/LearningRing';
import Image from 'next/image';
import { type StudyCounts } from '@/lib/study-metrics';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import StudyActivity, { type Activity } from '@/components/StudyActivity';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Award, BookOpen, Braces, Check, ClipboardList, Code2, Flag, Trophy } from 'lucide-react';
import { ADVANCED_PYTHON_COURSE, CPP_COURSE, OOP_PYTHON_COURSE, PRACTICE_PYTHON_COURSE, PYTHON_COURSE, courseHref, lastLessonKey } from '@/lib/courses';
import { authHref } from '@/lib/auth-return';
import { plural } from '@/lib/format';
import s from './dashboard.module.css';

interface LessonSummary {
  id: string;
  title: string;
  isCompleted: boolean;
  completedSteps: number;
  totalSteps: number;
  completedAt: string | null;
}
interface CourseSummary {
  slug: string;
  title: string;
  totalLessons: number;
  catalogLessonCount: number;
  completedLessons: number;
  nextLesson?: LessonSummary;
  recent: LessonSummary[];
  finishedModules: number;
  study: StudyCounts;
}
interface DashboardResponse {
  userId: string | null;
  name: string | null;
  groupId: string | null;
  role: string | null;
  courses: (Omit<CourseSummary, 'nextLesson' | 'recent' | 'finishedModules'> & { modules: { lessons: LessonSummary[] }[] })[];
}

interface Assignment {
  id: string;
  title: string;
  status: string;
  statusLabel: string;
  deadline: string | null;
}

const courseArt: Readonly<Partial<Record<string, { file: string; width: number; height: number; order: number }>>> = {
  [ADVANCED_PYTHON_COURSE]: { file: 'python-level-1.svg', width: 145, height: 78, order: 0 },
  [OOP_PYTHON_COURSE]: { file: 'python-oop.svg', width: 148, height: 81, order: 1 },
  [PRACTICE_PYTHON_COURSE]: { file: 'python-level-0.svg', width: 145, height: 81, order: 2 },
  [PYTHON_COURSE]: { file: 'python-level-0.svg', width: 145, height: 81, order: 2 },
};

export default function StudentDashboard() {
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [name, setName] = useState('');
  const [guest, setGuest] = useState(false);
  const [groupId, setGroupId] = useState<string | null | undefined>(undefined);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const [student, setStudent] = useState(false);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [activityUnavailable, setActivityUnavailable] = useState(false);
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [recentCourse, setRecentCourse] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setAssignments(null);
    setActivity(null);
    setActivityUnavailable(false);
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch('/api/course/summary', { signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Не удалось загрузить курсы');
        const { userId: accountId, name: accountName, groupId: accountGroup, role, courses: results } = await response.json() as DashboardResponse;
        if (!Array.isArray(results)) throw new Error('Некорректный ответ сервера');
        let recentLessonId: string | null = null;
        if (accountId) {
          try { recentLessonId = localStorage.getItem(lastLessonKey(accountId)); } catch {}
          if (role === 'STUDENT') fetch('/api/student/activity', { signal })
            .then(response => {
              if (!response.ok) throw new Error();
              return response.json();
            })
            .then(data => { if (!signal.aborted) setActivity(data); })
            .catch(() => { if (!signal.aborted) setActivityUnavailable(true); });
          fetch('/api/student/assignments', { signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => { if (!signal.aborted && Array.isArray(data?.assignments)) setAssignments(data.assignments); })
            .catch(() => undefined);
        }
        if (signal.aborted) return;
        let lastCourse: string | undefined;
        const summaries = results.map(({ modules, ...summary }) => {
          const lessons = modules.flatMap((module) => module.lessons);
          const recent = lessons.find((lesson) => lesson.id === recentLessonId);
          if (recent) lastCourse = summary.slug;
          return {
            ...summary,
            recent: lessons.filter(lesson => lesson.isCompleted && lesson.completedAt),
            finishedModules: modules.filter(module => {
              const eligible = module.lessons.filter(lesson => lesson.totalSteps > 0);
              return eligible.length > 0 && eligible.every(lesson => lesson.isCompleted);
            }).length,
            nextLesson: (recent && recent.totalSteps > 0 && !recent.isCompleted ? recent : undefined)
              ?? lessons.find((lesson) => lesson.totalSteps > 0 && !lesson.isCompleted && lesson.completedSteps > 0)
              ?? lessons.find((lesson) => lesson.totalSteps > 0 && !lesson.isCompleted),
          };
        });
        setName(typeof accountName === 'string' ? accountName.trim().split(/\s+/)[0] : '');
        setGuest(!accountId);
        setStudent(role === 'STUDENT');
        setGroupId(accountId ? accountGroup : undefined);
        setRecentCourse(lastCourse);
        setCourses(summaries);
      } catch {
        if (!signal.aborted) setFailed(true);
      }
    }

    load();
    return () => controller.abort();
  }, [attempt]);

  async function joinGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (joining || !inviteCode.trim()) return;
    setJoinError(''); setJoining(true);
    try {
      const response = await fetch('/api/student/group', { method: 'POST',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: inviteCode }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось присоединиться.');
      setGroupId(data.group.id);
      setInviteCode('');
      setAttempt(value => value + 1);
    } catch (error) {
      setJoinError(error instanceof Error ? error.message : 'Не удалось присоединиться.');
    } finally { setJoining(false); }
  }

  const active = courses?.find((course) => course.slug === recentCourse && course.nextLesson)
    ?? courses?.find((course) => course.nextLesson?.completedSteps)
    ?? courses?.find((course) => course.completedLessons && course.nextLesson)
    ?? courses?.find((course) => course.nextLesson);
  const lesson = active?.nextLesson;
  const remaining = lesson ? Math.max(0, lesson.totalSteps - lesson.completedSteps) : 0;
  const catalog = [...(courses ?? [])].sort((a, b) => (courseArt[a.slug]?.order ?? 3) - (courseArt[b.slug]?.order ?? 3));

  const completed = courses?.reduce((sum, course) => sum + course.completedLessons, 0) ?? 0;
  const exercises = courses?.reduce((sum, course) => sum + course.study.completedExercises, 0) ?? 0;
  const finishedModules = courses?.reduce((sum, course) => sum + course.finishedModules, 0) ?? 0;
  const recent = (courses ?? []).flatMap(course => course.recent.map(item => ({ ...item, course: course.slug })))
    .sort((left, right) => (right.completedAt ?? '').localeCompare(left.completedAt ?? '')).slice(0, 3);
  const pending = assignments?.filter(item => item.status !== 'ACCEPTED').sort((a,b)=>(a.deadline ?? '9999').localeCompare(b.deadline ?? '9999')) ?? [];
  const milestones = [
    { title: 'Первый урок', target: 'Завершить один урок', unlocked: completed > 0, icon: Flag },
    { title: 'Практик', target: 'Выполнить 10 заданий', unlocked: exercises >= 10, icon: Braces },
    { title: 'Раздел пройден', target: 'Завершить один раздел', unlocked: finishedModules > 0, icon: Trophy },
  ];

  return (
    <div className={s.dashboard}>
      {failed && <LoadError message="Не удалось загрузить курсы." onRetry={() => setAttempt(value => value + 1)} />}
      {!failed && !courses && <PageSkeleton label="Загрузка курсов" />}
      {!failed && courses && <>
        {!guest && groupId === null && <section className="card card-pad" style={{ marginBottom: 16 }}>
          <h2 className="h2">Вступить в группу преподавателя</h2>
          <p className="muted">Если вы уже зарегистрированы, введите код преподавателя. Ваши решения и прогресс сохранятся.</p>
          <form onSubmit={joinGroup} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input className="input" aria-label="Код группы" placeholder="Код группы"
              style={{ flex: '1 1 200px', maxWidth: 340 }} value={inviteCode}
              onChange={event => setInviteCode(event.target.value)} required maxLength={80} />
            <button type="submit" className="btn btn-primary" disabled={joining}>
              {joining ? 'Присоединяемся…' : 'Вступить в группу'}
            </button>
          </form>
          {joinError && <p role="alert" className="alert alert-danger" style={{ marginTop: 12 }}>{joinError}</p>}
        </section>}
        <section className={s.resume} aria-label={guest ? 'Гостевой просмотр' : 'Продолжение обучения'}>
          <div className={s.intro}>
            <h1>{guest ? 'Учитесь в Ilmhona' : name ? <>Привет, <span>{name}!</span></> : 'Привет!'}</h1>
            {guest ? <>
              <p className={s.guestIntro}>Материалы курса открыты. Войдите, чтобы проверять решения и сохранять прогресс.</p>
              <div className={s.guestActions}>
                <Link href={authHref('login', '/student/dashboard')} className="btn btn-primary">Войти <ArrowRight size={19} aria-hidden /></Link>
                <Link href={authHref('register', '/student/dashboard')} className={s.guestRegister}>Создать аккаунт</Link>
              </div>
            </> : active && lesson ? <>
              <div className={s.next}><span>{active.title} · Следующий урок</span>
                <strong>{lesson.title}</strong>
                <small>{remaining} {plural(remaining, 'шаг', 'шага', 'шагов')} до завершения урока</small>
              </div>
              <Link href={lessonHref(lesson.id)} className={s.resumeButton}>Продолжить обучение <ArrowRight aria-hidden /></Link>
            </> : <p>{courses.length ? 'Все доступные уроки пройдены.' : 'Курсы пока не опубликованы.'}</p>}
          </div>
          <div className={s.heroArt} aria-hidden>
            <Image src="/dashboard/hero-laptop.svg" alt="" width={454} height={190} priority />
            <svg className={s.heroMarks} viewBox="0 0 38 48" fill="none" aria-hidden="true">
              <path d="m25 5 10 13M9 22l16 8M5 45l17-3" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" />
            </svg>
          </div>
        </section>
        <div className={s.board} data-guest={guest || undefined}>
          <div className={s.courses}>
            {!!courses.length && <section aria-labelledby="my-courses">
              <h2 id="my-courses">{guest ? 'Доступные курсы' : 'Мои курсы'}</h2>
              <div className={s.catalog}>{catalog.map(course => {
                const art = courseArt[course.slug];
                return (
                  <Link key={course.slug} href={courseHref(course.slug)} className={s.course}>
                    {art && <Image className={s.courseArt} src={`/dashboard/${art.file}`} alt="" width={art.width} height={art.height} />}
                    <div className={s.cardTop}>
                      <span className={s.courseIcon}>{course.slug === CPP_COURSE ? <Braces aria-hidden /> : <Code2 aria-hidden />}</span>
                      {!guest && <LearningRing done={course.study.completedAll} total={course.study.allSteps} label="Шаги курса" />}
                    </div>
                    <strong className={s.courseTitle}>{course.title}</strong>
                    <span className={s.courseCount}>{guest
                      ? `${course.catalogLessonCount} ${plural(course.catalogLessonCount, 'урок', 'урока', 'уроков')}`
                      : `${course.completedLessons} из ${course.totalLessons} уроков`}</span>
                    <span className={s.courseArrow}><ArrowRight aria-hidden /></span>
                  </Link>
                );
              })}</div>
            </section>}
            {!courses.length && guest && <p>Курсы пока не опубликованы.</p>}
          </div>
          {student && <div className={s.activity}>
            {activity ? <StudyActivity activity={activity} variant="dashboard" /> : activityUnavailable ?
              <section className={s.panel}><LoadError message="Не удалось загрузить активность." onRetry={() => setAttempt(value => value + 1)} /></section> :
              <p role="status" className="muted">Загрузка активности…</p>}
          </div>}
          {!guest && <>
            <section className={`${s.panel} ${s.assignments}`} aria-labelledby="student-assignments">
              <header><ClipboardList aria-hidden /><h2 id="student-assignments">Задания от преподавателя</h2></header>
              {pending.length ? <ul className={s.list}>{pending.slice(0, 3).map(item => <li key={item.id}>
                <strong>{item.title}</strong><span>{item.statusLabel}{item.deadline ? ' · до ' + new Date(item.deadline).toLocaleDateString('ru-RU') : ''}</span>
              </li>)}</ul> : <p>{assignments ? 'Нет заданий, ожидающих выполнения.' : 'Список заданий доступен на отдельной странице.'}</p>}
              <Link href="/student/assignments" className={s.panelLink}>Открыть задания <ArrowRight size={16} aria-hidden /></Link>
            </section>
            <aside className={s.details} aria-label="Мой прогресс">
            <section className={`${s.panel} ${s.stats}`} aria-labelledby="study-numbers">
              <header><BookOpen aria-hidden /><h2 id="study-numbers">Мой прогресс</h2></header>
              <dl><div><dt>Уроков</dt><dd>{completed}</dd></div><div><dt>Заданий</dt><dd>{exercises}</dd></div><div><dt>Разделов</dt><dd>{finishedModules}</dd></div></dl>
              <Link href="/student/progress" className={s.panelLink}>Вся успеваемость <ArrowRight size={16} aria-hidden /></Link>
              {student && <Link href="/student/attempts" className={s.panelLink}>История решений <ArrowRight size={16} aria-hidden /></Link>}
            </section>
            {student && typeof activity?.rewardPoints === 'number' && <section className={s.panel} aria-labelledby="rating-balance">
              <h2 id="rating-balance">Баллы за задачи</h2><strong>{activity.rewardPoints} баллов · уровень {1+Math.floor(activity.rewardPoints/200)}</strong>
              <progress aria-label="Прогресс уровня" max={200} value={activity.rewardPoints%200}/>
              <p>До следующего уровня — {200-activity.rewardPoints%200} баллов</p>
              <Link className={s.panelLink} href="/student/rating">Место в рейтинге <ArrowRight size={16}/></Link>
            </section>}
            <section className={s.panel} aria-labelledby="achievements">
              <header><Award aria-hidden /><h2 id="achievements">Достижения</h2></header>
              <ul className={s.badges}>{milestones.map(({ title, target, unlocked, icon: Icon }) =>
                <li key={title} data-unlocked={unlocked || undefined}>
                  <span className={s.badgeIcon}><Icon size={19} aria-hidden /></span>
                  <span><strong>{title}</strong><small>{target}</small></span>
                  {unlocked && <Check size={17} aria-label="Получено" />}
                </li>
              )}</ul>
            </section>
            <section className={s.panel} aria-labelledby="recent-topics">
              <header><Flag aria-hidden /><h2 id="recent-topics">Недавно пройдено</h2></header>
              {recent.length ? <ul className={s.list}>{recent.map(item => <li key={item.id}>
                <Link href={lessonHref(item.id)}>{item.title}</Link>
                <span>{item.course === CPP_COURSE ? 'C++' : 'Python'}</span>
              </li>)}</ul> : <p>Здесь появятся завершённые уроки.</p>}
            </section>
            </aside>
          </>}
        </div>
      </>}
    </div>
  );
}
