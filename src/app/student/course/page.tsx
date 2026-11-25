'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { CPP_COURSE, courseHref } from '@/lib/courses';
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
  completedLessons: number;
  modules: Module[];
}

function CourseTree() {
  const slug = useSearchParams().get('course') || CPP_COURSE;
  const [course, setCourse] = useState<Course | null>(null);
  const [catalog, setCatalog] = useState<{ slug: string; title: string }[]>([]);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setCourse(null);

    async function load() {
      try {
        const response = await fetch(`/api/course?course=${encodeURIComponent(slug)}`, { signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        setCatalog(data.courses || []);
        if (!data.course) return;
        const modules: Module[] = data.course.modules;
        const current = modules.find((m) => m.lessons.some((l) => !l.isCompleted));
        const anchor = Number(window.location.hash.replace('#week-', ''));
        setCourse(data.course);
        setExpanded({ [current?.weekNumber ?? 1]: true, ...(anchor ? { [anchor]: true } : {}) });
        if (anchor) requestAnimationFrame(() => document.getElementById(`week-${anchor}`)?.scrollIntoView());
      } catch (error) {
        if (!controller.signal.aborted) console.error(error);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [slug]);

  return (
    <div className={`page ${s.page}`}>
      <nav aria-label="Курсы" className={s.switcher}>
        {catalog.map((item) => (
          <Link key={item.slug} href={courseHref(item.slug)} aria-current={item.slug === slug ? 'page' : undefined}>
            {item.title}
          </Link>
        ))}
      </nav>
      {loading ? <p role="status">Загрузка уроков…</p> : !course ? <p role="alert">Курс недоступен.</p> : (
        <>
          <div className="page-head">
            <div>
              <h1 className="h1">{course.title}</h1>
              <p>Пройдено {course.completedLessons} из {course.totalLessons}</p>
            </div>
          </div>
          <div className={s.modules}>
            {course.modules.map((module) => {
              const done = module.lessons.filter((lesson) => lesson.isCompleted).length;
              const open = !!expanded[module.weekNumber];
              return (
                <section key={module.id} id={`week-${module.weekNumber}`} className={s.module}>
                  <h2>
                    <button type="button" aria-expanded={open} onClick={() => setExpanded((prev) => ({ ...prev, [module.weekNumber]: !open }))}>
                      <span>{module.title}</span>
                      <small>{done} / {module.lessons.length}</small>
                      <ChevronDown size={18} aria-hidden />
                    </button>
                  </h2>
                  {open && (
                    <ul>
                      {module.lessons.map((lesson) => (
                        <li key={lesson.id}>
                          <Link href={`/student/lesson/${lesson.id}`}>
                            <span><strong>{lesson.title}</strong>{lesson.description && <small>{lesson.description}</small>}</span>
                            <span className={s.lessonStatus}>{lesson.isCompleted
                              ? <Check size={18} aria-label="Пройден" />
                              : lesson.completedSteps > 0 ? `${lesson.completedSteps} / ${lesson.totalSteps}` : <ArrowRight size={18} aria-hidden />}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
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
  return <Suspense fallback={<div className="page" role="status">Загрузка уроков…</div>}><CourseTree /></Suspense>;
}
