import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CPP_COURSE, PYTHON_COURSE, courseHref } from '@/lib/courses';
import { plural } from '@/lib/format';
import s from './home.module.css';

const legacyPython = process.env.PYTHON_CURRICULUM === 'legacy';
const courses = [
  { slug: PYTHON_COURSE, title: 'Python LVL 0', lessons: legacyPython ? 37 : 52, description: legacyPython ? 'Ввод и вывод, условия, циклы, строки, списки и функции.' : 'Ввод и вывод, условия, циклы, строки, списки, функции и мини-проекты.' },
  { slug: CPP_COURSE, title: 'C++ для начинающих', lessons: 24, description: 'Основы C++, массивы, алгоритмы и итоговый консольный проект.' },
];

export default function HomePage() {
  return (
    <div className={`page ${s.home}`}>
      <section className={s.intro}>
        <h1>Практика программирования</h1>
        <p>Изучайте Python и C++ по шагам. Читайте теорию, пишите код и проверяйте решения прямо в уроке.</p>
        <a href="#courses" className="btn btn-primary">Выбрать курс <ArrowRight aria-hidden /></a>
      </section>
      <section aria-labelledby="courses">
        <h2 id="courses">Курсы</h2>
        <ul className={s.list}>
          {courses.map((course) => (
            <li key={course.slug}>
              <Link href={courseHref(course.slug)} className={s.course}>
                <span><strong>{course.title}</strong><small>{course.description}</small></span>
                <span className={s.count}>{course.lessons} {plural(course.lessons, 'урок', 'урока', 'уроков')}</span>
                <ArrowRight size={18} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <p className={s.register}>Впервые в Ilmhona? <Link href="/register">Зарегистрироваться</Link></p>
      </section>
    </div>
  );
}
