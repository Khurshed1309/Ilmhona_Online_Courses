import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import s from './home.module.css';

const legacyPython = process.env.PYTHON_CURRICULUM === 'legacy';
const courses = [
  { language: 'Python', title: 'Python LVL 0', lessons: legacyPython ? 37 : 52, description: legacyPython ? 'Ввод и вывод, условия, циклы, строки, списки и функции.' : 'Ввод и вывод, условия, циклы, строки, списки, функции и мини-проекты.' },
  { language: 'C++', title: 'C++ для начинающих', lessons: 24, description: 'Основы C++, массивы, алгоритмы и итоговый консольный проект.' },
];

export default function HomePage() {
  return (
    <div className={`page ${s.home}`}>
      <section className={s.intro}>
        <h1>Практика программирования</h1>
        <p>Выберите курс, откройте тему, которую прошли на занятии, и решайте задачи в редакторе. Проверка покажет, на каких тестах сработал ваш код.</p>
        <div className={s.actions}>
          <Link href="/login" className="btn btn-primary">Войти <ArrowRight size={18} /></Link>
          <Link href="/register" className="btn btn-secondary">Зарегистрироваться</Link>
        </div>
      </section>

      <section className={s.courses} aria-labelledby="courses">
        <h2 id="courses">Курсы</h2>
        <div className={s.list}>
          {courses.map((course) => (
            <article key={course.language} className={s.course}>
              <span className={s.language}>{course.language}</span>
              <h3>{course.title}</h3>
              <p>{course.description}</p>
              <span className="muted">{course.lessons} {[24, 52].includes(course.lessons) ? 'урока' : 'уроков'}</span>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
