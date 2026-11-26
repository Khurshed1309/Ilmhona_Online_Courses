'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Check, ChevronDown, Search } from 'lucide-react';
import { CPP_COURSE, courseHref } from '@/lib/courses';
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
  completedLessons: number;
  modules: Module[];
}

function CourseTree() {
  const slug = useSearchParams().get('course') || CPP_COURSE;
  const [course, setCourse] = useState<Course | null>(null);
  const [catalog, setCatalog] = useState<{ slug: string; title: string }[]>([]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setCourse(null);
    setQuery('');

    async function load() {
      try {
        const response = await fetch(`/api/course?course=${encodeURIComponent(slug)}`, { signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        setCatalog(data.courses || []);
        if (!data.course) return;
        const modules: Module[] = data.course.modules;
        const current = modules.find((m) => m.lessons.some((l) => l.totalSteps > 0 && !l.isCompleted));
        const anchor = Number(window.location.hash.replace('#week-', ''));
        setCourse(data.course);
        setExpanded({ [current?.weekNumber ?? 1]: true, ...(anchor ? { [anchor]: true } : {}) });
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
  const current = course?.modules.find((module) => module.lessons.some((lesson) => lesson.totalSteps > 0 && !lesson.isCompleted));
  const modules = course?.modules.flatMap((module) => {
    const matchesModule = module.title.toLocaleLowerCase('ru').includes(term);
    const lessons = matchesModule ? module.lessons : module.lessons.filter((lesson) =>
      `${lesson.title} ${lesson.description ?? ''}`.toLocaleLowerCase('ru').includes(term));
    return lessons.length || !term ? [{ module, lessons }] : [];
  });

  return (
    <div className={`page ${s.page}`}>
      <nav aria-label="Курсы" className={s.switcher}>
        {catalog.map((item) => (
          <Link key={item.slug} href={courseHref(item.slug)} aria-current={item.slug === slug ? 'page' : undefined}>
            {item.title}
          </Link>
        ))}
      </nav>
      {loading ? <PageSkeleton label="Загрузка уроков" /> : !course ? <><p role="alert">Курс недоступен.</p><button className="btn btn-secondary" onClick={() => setAttempt(value => value + 1)}>Повторить</button></> : (
        <>
          <div className={s.heading}>
            <div>
              <h1 className="h1">{course.title}</h1>
              {course.modules[0]?.id.startsWith("stepik-58852-section-") && <Link className="card-link" href="/student/course/stepik-attribution">Об учебных материалах</Link>}
              <p>Пройдено {course.completedLessons} из {course.totalLessons} уроков
                {course.catalogLessonCount > course.totalLessons && <> · {course.catalogLessonCount - course.totalLessons} пока без зачёта</>}</p>
              <progress max={Math.max(1, course.totalLessons)} value={course.completedLessons} aria-label="Прогресс курса" />
            </div>
            <label className={s.search}>
              <Search size={16} aria-hidden />
              <span className="sr-only">Поиск урока</span>
              <input type="search" placeholder="Поиск урока" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
          </div>
          <div className={s.modules}>
            {!modules?.length && <p role="status">Уроки не найдены.</p>}
            {modules?.map(({ module, lessons }) => {
              const done = module.lessons.filter((lesson) => lesson.isCompleted).length;
              const open = !!term || !!expanded[module.weekNumber];
              const active = current?.id === module.id;
              return (
                <section key={module.id} id={`week-${module.weekNumber}`} className={s.module} data-current={active || undefined}>
                  <h2>
                    <button type="button" aria-expanded={open} aria-controls={`lessons-${module.id}`}
                      disabled={!!term} onClick={() => setExpanded((prev) => ({ ...prev, [module.weekNumber]: !open }))}>
                      <span>{module.title}{active && <small className={s.current}>Текущий модуль</small>}</span>
                      <small>{done} / {module.lessons.filter(lesson => lesson.totalSteps > 0).length}</small>
                      <ChevronDown size={16} aria-hidden />
                    </button>
                  </h2>
                  <div id={`lessons-${module.id}`} className={s.modulePanel} data-open={open || undefined} inert={!open}><div><ul>
                    {lessons.map((lesson) => (
                      <li key={lesson.id}>
                        <Link href={`/student/lesson/${lesson.id}`} prefetch={false}>
                          <strong>{lesson.title}</strong>
                          <span className={s.lessonStatus}>{lesson.totalSteps === 0 ? (
                            <small>Без зачёта</small>
                          ) : lesson.isCompleted ? (
                            <><Check size={16} aria-hidden /><span className="sr-only">Пройден</span></>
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
