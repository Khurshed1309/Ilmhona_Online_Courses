import { publishedCourseWhere } from '@/lib/published-study';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { courseHref } from '@/lib/courses';
import { db } from '@/lib/db';
import { plural } from '@/lib/format';
import s from './home.module.css';

// Read publication state at request time; the build does not need a database.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const catalog = await db.course.findMany({
    where: publishedCourseWhere,
    select: { slug: true, title: true, description: true, modules: { select: { _count: { select: { lessons: { where: { orderIndex: { gte: 0 } } } } } } } },
    orderBy: { title: 'asc' },
  }).catch(() => null);
  const courses = catalog?.map(({ modules, ...course }) => ({
    ...course, lessons: modules.reduce((total, module) => total + module._count.lessons, 0),
  }));

  return (
    <div className={`page ${s.home}`}>
      <section className={s.intro}>
        <h1>Практика программирования</h1>
        <p>Изучайте Python и C++ по шагам. Читайте теорию, пишите код и проверяйте решения прямо в уроке.</p>
        <a href="#courses" className="btn btn-primary">Выбрать курс <ArrowRight aria-hidden /></a>
      </section>
      <section aria-labelledby="courses">
        <h2 id="courses">Курсы</h2>
        {courses === undefined ? <div role="alert">
          <p>Не удалось загрузить курсы.</p>
          <a href="/" className="btn btn-secondary">Повторить</a>
        </div> : courses.length === 0 ? <p>Курсы пока не опубликованы.</p> : <ul className={s.list}>
          {courses.map((course) => (
            <li key={course.slug}>
              <Link href={courseHref(course.slug)} className={s.course}>
                <span><strong>{course.title}</strong><small>{course.description}</small></span>
                <span className={s.count}>{course.lessons} {plural(course.lessons, 'урок', 'урока', 'уроков')}</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>}
        <p className={s.register}>Впервые в Ilmhona? <Link href="/register">Зарегистрироваться</Link></p>
      </section>
    </div>
  );
}
