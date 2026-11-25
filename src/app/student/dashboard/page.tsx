'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { courseHref } from '@/lib/courses';
import { plural } from '@/lib/format';
import s from './dashboard.module.css';

interface CourseSummary {
  slug: string;
  title: string;
  totalLessons: number;
  completedLessons: number;
  nextLesson?: { id: string; title: string; isCompleted: boolean; completedSteps: number };
}

export default function StudentDashboard() {
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const read = async (url: string) => {
      const response = await fetch(url, { signal: controller.signal });
      const data = await response.json();
      if (!response.ok && !data.courses) throw new Error(data.error);
      return data;
    };

    async function load() {
      try {
        const initial = await read('/api/course');
        const results = await Promise.all(initial.courses.map(({ slug }: { slug: string }) =>
          slug === initial.course?.slug ? initial : read(`/api/course?course=${encodeURIComponent(slug)}`)
        ));
        setCourses(results.map(({ course }) => {
          const lessons = course.modules.flatMap((module: any) => module.lessons);
          return {
            slug: course.slug,
            title: course.title,
            totalLessons: course.totalLessons,
            completedLessons: course.completedLessons,
            nextLesson: lessons.find((lesson: any) => !lesson.isCompleted && lesson.completedSteps > 0)
              ?? lessons.find((lesson: any) => !lesson.isCompleted),
          };
        }));
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    load();
    return () => controller.abort();
  }, []);

  return (
    <div className={`page ${s.dashboard}`}>
      <div className="page-head">
        <div>
          <h1 className="h1">Мои курсы</h1>
          <p>Откройте нужную тему или продолжите с последнего незаконченного урока.</p>
        </div>
      </div>
      {failed && <p role="alert">Не удалось загрузить курсы. Обновите страницу.</p>}
      {!failed && !courses && <p role="status">Загрузка курсов…</p>}
      {courses?.length === 0 && <p>Курсы пока не опубликованы.</p>}
      <div className={s.courses}>
        {courses?.map((course) => (
          <section key={course.slug} className={s.course}>
            <h2>{course.title}</h2>
            <p className="muted">Пройдено {course.completedLessons} из {course.totalLessons} {plural(course.totalLessons, 'урока', 'уроков', 'уроков')}</p>
            <progress max={Math.max(1, course.totalLessons)} value={course.completedLessons} aria-label={`Прогресс курса ${course.title}`} />
            {course.nextLesson && <p className={s.next}><span>Следующий урок</span>{course.nextLesson.title}</p>}
            <div className={s.actions}>
              {course.nextLesson && (
                <Link href={`/student/lesson/${course.nextLesson.id}`} className="btn btn-primary">
                  {course.nextLesson.completedSteps ? 'Продолжить' : 'Открыть урок'} <ArrowRight size={16} />
                </Link>
              )}
              <Link href={courseHref(course.slug)} className="btn btn-secondary">Все уроки</Link>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
