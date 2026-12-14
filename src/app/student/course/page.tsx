'use client';

import { lessonHref } from '@/lib/lesson-address.cjs';
import StudyMetrics from '@/components/StudyMetrics';
import LearningProgress from '@/components/LearningProgress';
import { type StudyCounts } from '@/lib/study-metrics';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, BookOpen, Check, ChevronDown, CircleDashed, Flag, Route, Search, Trophy } from 'lucide-react';
import { ADVANCED_PYTHON_COURSE, CPP_COURSE, OOP_PYTHON_COURSE, PRACTICE_PYTHON_COURSE, courseHref, lastLessonKey } from '@/lib/courses';
import PageSkeleton from '@/components/PageSkeleton';
import s from './course.module.css';

interface Lesson {
  id: string;
  title: string;
  description: string;
  totalSteps: number;
  completedSteps: number;
  isCompleted: boolean;
}

interface Module {
  id: string;
  weekNumber: number;
  title: string;
  lessons: Lesson[];
}

interface Course {
  slug: string;
  title: string;
  totalLessons: number;
  catalogLessonCount: number;
  study: StudyCounts;
  completedLessons: number;
  modules: Module[];
}

function CourseTree() {
  const slug = useSearchParams().get('course') || PRACTICE_PYTHON_COURSE;
  const [course, setCourse] = useState<Course | null>(null);
  const [catalog, setCatalog] = useState<{ slug: string; title: string }[]>([]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [lastLesson, setLastLesson] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setCourse(null);
    setQuery('');
    setLastLesson(null);

    async function load() {
      try {
        const { signal } = controller;
        const [data, account] = await Promise.all([
          fetch(`/api/course?course=${encodeURIComponent(slug)}`, { signal }).then(response => response.json()),
          fetch('/api/auth/me', { signal }).then(response => response.json()).catch(() => null),
        ]);
        if (controller.signal.aborted) return;
        setCatalog(data.courses || []);
        if (!data.course) return;
        const modules: Module[] = data.course.modules.filter((module: Module) => module.lessons.length > 0);
        let last: string | null = null;
        if (account?.user?.id) {
          try { last = localStorage.getItem(lastLessonKey(account.user.id)); } catch {}
        }
        setLastLesson(last);
        const current = modules.find(module => module.lessons.some(lesson => lesson.id === last)) ??
          modules.find(module => module.lessons.some(lesson => lesson.totalSteps > 0 && !lesson.isCompleted));
        const anchor = Number(window.location.hash.replace('#week-', ''));
        setCourse({ ...data.course, modules });
        setExpanded({ [current?.weekNumber ?? modules[0]?.weekNumber ?? 1]: true, ...(anchor ? { [anchor]: true } : {}) });
        if (anchor) requestAnimationFrame(() => document.getElementById(`week-${anchor}`)?.scrollIntoView());
      } catch {
        if (!controller.signal.aborted) setCourse(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [slug, attempt]);

  const term = query.trim().toLocaleLowerCase('ru');
  const allLessons = course?.modules.flatMap(module => module.lessons) ?? [];
  const nextLesson = allLessons.find(lesson => lesson.id === lastLesson) ??
    allLessons.find(lesson => lesson.totalSteps > 0 && !lesson.isCompleted);
  const current = course?.modules.find(module => module.lessons.some(lesson => lesson.id === nextLesson?.id));
  const modules = course?.modules.flatMap((module, index) => {
    const matchesModule = module.title.toLocaleLowerCase('ru').includes(term);
    const lessons = matchesModule ? module.lessons : module.lessons.filter((lesson) =>
      `${lesson.title} ${lesson.description ?? ''}`.toLocaleLowerCase('ru').includes(term));
    return lessons.length || !term ? [{ module, lessons, number: index + 1 }] : [];
  });

  return (
    <div className={`page ${s.page}`} data-language={slug === CPP_COURSE ? 'cpp' : 'python'}>
      {catalog.some(item => item.slug !== slug) && (
        <nav aria-label="Курсы" className={s.switcher}>
          {catalog.map((item) => (
            <Link key={item.slug} href={courseHref(item.slug)} aria-current={item.slug === slug ? 'page' : undefined}>
              {item.title}
            </Link>
          ))}
        </nav>
      )}
      {loading ? <PageSkeleton label="Загрузка уроков" /> : !course ? <><p role="alert">Курс недоступен.</p><button className="btn btn-secondary" onClick={() => setAttempt(value => value + 1)}>Повторить</button></> : (
        <>
          <div className={s.heading}>
            <div>
              <span className={s.routeLabel}><Route size={17} aria-hidden /> Маршрут курса</span>
              <h1 className="h1">{course.title}</h1>
              {(course.modules[0]?.id.startsWith("stepik-58852-section-") || slug === ADVANCED_PYTHON_COURSE) &&
                <Link className="card-link" href={slug === ADVANCED_PYTHON_COURSE ? '/student/course/advanced-materials' : '/student/course/materials'}>Об учебных материалах</Link>}
              {slug === OOP_PYTHON_COURSE && <Link className="card-link" href="/student/course/oop-materials">Об учебных материалах</Link>}
              <StudyMetrics study={course.study} />

            </div>
            <LearningProgress done={course.study.completedAll} total={course.study.allSteps} label="Общий прогресс курса" />
          </div>
          <div className={s.tools}>
            <h2>Разделы курса</h2>
            <label className={s.search}>
              <Search size={16} aria-hidden />
              <span className="sr-only">Поиск урока</span>
              <input type="search" placeholder="Поиск урока" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
          </div>
          <div className={s.modules}>
            {!modules?.length && <p role="status">Уроки не найдены.</p>}
            {modules?.map(({ module, lessons, number }) => {
              const done = module.lessons.filter((lesson) => lesson.isCompleted).length;
              const open = !!term || !!expanded[module.weekNumber];
              const active = current?.id === module.id;
              const eligible = module.lessons.filter(lesson => lesson.totalSteps > 0).length;
              const final = /итогов|контрольн|экзамен/i.test(module.title);
              const ChapterIcon = eligible > 0 && done === eligible ? Check : final ? Trophy : active ? Flag : BookOpen;
              return (
                <section key={module.id} id={`week-${module.weekNumber}`} className={s.module} data-current={active || undefined} data-complete={eligible > 0 && done === eligible || undefined} data-final={final || undefined}>
                  <h2>
                    <button type="button" aria-expanded={open} aria-controls={`lessons-${module.weekNumber}`}
                      disabled={!!term} onClick={() => setExpanded((prev) => ({ ...prev, [module.weekNumber]: !open }))}>
                      <span className={s.chapterIcon}><ChapterIcon size={23} aria-hidden /></span>
                      <span className={s.chapterName}>{module.title}
                        <small>Раздел {number}{active ? ' · Текущий' : final ? ' · Итоговая работа' : ''} · {module.lessons.length} ур. · {done}/{eligible} пройдено</small>
                        {eligible > 0 && <progress max={eligible} value={done} aria-label="Завершённые уроки раздела" />}
                      </span>
                      <ChevronDown size={16} aria-hidden />
                    </button>
                  </h2>
                  <div id={`lessons-${module.weekNumber}`} className={s.modulePanel} data-open={open || undefined} inert={!open}><div><ul>
                    {lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <Link href={lessonHref(lesson.id)} prefetch={false}
                          aria-current={lesson.id === lastLesson ? 'location' : undefined}
                          data-state={lesson.totalSteps === 0 ? 'unavailable' : lesson.isCompleted ? 'done' : lesson.id === nextLesson?.id ? 'current' : lesson.completedSteps ? 'started' : 'new'}>
                          <span className={s.lessonIcon} aria-hidden>{lesson.totalSteps === 0 ? <CircleDashed size={17} /> : lesson.isCompleted ?
                            <Check size={17} /> : lesson.id === nextLesson?.id ? <Flag size={17} /> : <BookOpen size={17} />}</span>
                          <strong>{lesson.title}</strong>
                          <span className={s.lessonStatus}>{lesson.totalSteps === 0 ? (
                            <small>Без зачёта</small>
                          ) : lesson.isCompleted ? (
                            <><Check size={16} aria-hidden /><span className="sr-only">Пройден</span></>
                          ) : lesson.id === nextLesson?.id ? (
                            <small>{lesson.id === lastLesson ? 'Текущий' : 'Следующий'}</small>
                          ) : lesson.completedSteps > 0 ? (
                            <span aria-label={`Пройдено ${lesson.completedSteps} из ${lesson.totalSteps} шагов`}>{lesson.completedSteps} / {lesson.totalSteps}</span>
                          ) : (
                            <><ArrowRight size={16} aria-hidden /><span className="sr-only">Не начат</span></>
                          )}</span>
                        </Link>
                      </li>
                    ))}
                  </ul></div></div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function CourseTreePage() {
  return <Suspense fallback={<PageSkeleton label="Загрузка уроков" />}><CourseTree /></Suspense>;
}
