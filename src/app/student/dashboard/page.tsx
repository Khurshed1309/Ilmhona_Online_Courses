'use client';

import StudyMetrics from '@/components/StudyMetrics';
import { type StudyCounts } from '@/lib/study-metrics';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { courseHref, lastLessonKey } from '@/lib/courses';
import { plural } from '@/lib/format';
import s from './dashboard.module.css';

interface LessonSummary {
  id: string;
  title: string;
  isCompleted: boolean;
  completedSteps: number;
  totalSteps: number;
}
interface CourseSummary {
  slug: string;
  title: string;
  totalLessons: number;
  completedLessons: number;
  nextLesson?: LessonSummary;
  study: StudyCounts;
}
interface CourseResponse {
  courses: { slug: string }[];
  course?: Omit<CourseSummary, 'nextLesson'> & { modules: { lessons: LessonSummary[] }[] };
}

export default function StudentDashboard() {
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [recentCourse, setRecentCourse] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    const { signal } = controller;
    async function readCourse(url: string): Promise<CourseResponse> {
      const response = await fetch(url, { signal });
      const data = await response.json();
      if (!response.ok && !Array.isArray(data.courses)) throw new Error(data.error);
      return data;
    }

    async function load() {
      try {
        const [initial, account] = await Promise.all([
          readCourse('/api/course'),
          fetch('/api/auth/me', { signal }).then((response) => response.json()).catch(() => null),
        ]);
        const accountId: string | undefined = account?.user?.id;
        let recentLessonId: string | null = null;
        if (accountId) {
          try { recentLessonId = localStorage.getItem(lastLessonKey(accountId)); } catch {}
        }
        const results = await Promise.all(initial.courses.map(({ slug }) =>
          slug === initial.course?.slug ? initial : readCourse(`/api/course?course=${encodeURIComponent(slug)}`),
        ));
        if (signal.aborted) return;
        let lastCourse: string | undefined;
        const summaries = results.flatMap(({ course }) => {
          if (!course) return [];
          const { modules, ...summary } = course;
          const lessons = modules.flatMap((module) => module.lessons);
          const recent = lessons.find((lesson) => lesson.id === recentLessonId);
          if (recent) lastCourse = course.slug;
          return [{
            ...summary,
            nextLesson: (recent && recent.totalSteps > 0 && !recent.isCompleted ? recent : undefined)
              ?? lessons.find((lesson) => lesson.totalSteps > 0 && !lesson.isCompleted && lesson.completedSteps > 0)
              ?? lessons.find((lesson) => lesson.totalSteps > 0 && !lesson.isCompleted),
          }];
        });
        setRecentCourse(lastCourse);
        setCourses(summaries);
      } catch {
        if (!signal.aborted) setFailed(true);
      }
    }

    load();
    return () => controller.abort();
  }, [attempt]);

  const active = courses?.find((course) => course.slug === recentCourse && course.nextLesson)
    ?? courses?.find((course) => course.nextLesson?.completedSteps)
    ?? courses?.find((course) => course.completedLessons && course.nextLesson)
    ?? courses?.find((course) => course.nextLesson);
  const lesson = active?.nextLesson;
  const remaining = lesson ? Math.max(0, lesson.totalSteps - lesson.completedSteps) : 0;

  return (
    <div className={`page ${s.dashboard}`}>
      <h1 className="h1">Мои курсы</h1>
      {failed && <LoadError message="Не удалось загрузить курсы." onRetry={() => setAttempt(value => value + 1)} />}
      {!failed && !courses && <PageSkeleton label="Загрузка курсов" />}
      {courses?.length === 0 && <p>Курсы пока не опубликованы.</p>}
      {active && lesson && (
        <section className={s.resume} aria-label="Следующий урок">
          <div>
            <Link href={courseHref(active.slug)} className={s.courseLink}>{active.title}</Link>
            <h2>{lesson.title}</h2>
            <p>В уроке осталось {remaining} {plural(remaining, 'шаг', 'шага', 'шагов')}</p>
          </div>
          <Link href={`/student/lesson/${lesson.id}`} className="btn btn-primary">
            Продолжить обучение <ArrowRight aria-hidden />
          </Link>
        </section>
      )}
      {!!courses?.length && <section className={s.catalog} aria-label="Оглавления курсов">
        {courses.map((course) => (
          <Link key={course.slug} href={courseHref(course.slug)} className={s.course}>
            <div>
              <strong>{course.title}</strong>
              <StudyMetrics study={course.study} />
            </div>
            <progress max={Math.max(1, course.study.allSteps)} value={course.study.completedAll} aria-label={`Общий прогресс курса ${course.title}`} />
            <ArrowRight size={17} aria-hidden />
          </Link>
        ))}
      </section>}
    </div>
  );
}
