import Link from 'next/link';
import { BookOpen, Braces, CheckCircle2, Code2, History, Terminal } from 'lucide-react';
import IlmhonaLogo from '@/components/IlmhonaLogo';
import { courseHref } from '@/lib/courses';
import { db } from '@/lib/db';
import { plural } from '@/lib/format';
import { listedCourseWhere, studyCourseViewerScope } from '@/lib/published-study';
import s from './home.module.css';

export const dynamic = 'force-dynamic';

const faq = [
  ['Нужен ли опыт программирования?', 'Курс начинается с вывода текста и ввода данных. Более сложные темы появляются постепенно, после упражнений для закрепления.'],
  ['Нужно ли устанавливать Python?', 'Редактор и консоль встроены в урок. Для обучения достаточно браузера.'],
  ['Что доступно без аккаунта?', 'Гостям доступны каталог, теория и условия задач. Войдите, чтобы запускать код, отправлять решения и сохранять прогресс.'],
  ['Как начисляются баллы?', 'Первое успешное решение задачи приносит от 10 до 80 рейтинговых баллов. Место среди учеников можно посмотреть в разделе «Рейтинг».'],
  ['Можно ли заниматься с телефона?', 'Да. В мобильной версии условие, редактор и результат открываются во вкладках.'],
];

export default async function HomePage() {
  const catalog = await db.course.findMany({
    where: { ...listedCourseWhere, ...studyCourseViewerScope(false) },
    select: { slug: true, title: true, description: true, modules: { select: { _count: { select: { lessons: { where: { orderIndex: { gte: 0 } } } } } } } },
    orderBy: { title: 'asc' },
  }).catch(() => null);
  const courses = catalog?.map(({ modules, ...course }) => ({
    ...course, lessons: modules.reduce((total, module) => total + module._count.lessons, 0),
  }));

  return (
    <div className={`page ${s.home}`}>
      <section className={s.hero} aria-labelledby="intro">
        <div className={s.intro}>
          <h1 id="intro">Изучайте Python на практике</h1>
          <p>Читайте теорию, пишите код и проверяйте решения в браузере. Начните с первой программы и двигайтесь по урокам в своём темпе.</p>
          <div className={s.actions}>
            <a href="#courses" className="btn btn-primary">Начать обучение</a>
            <Link href="/login" className="btn btn-ghost">Войти</Link>
          </div>
        </div>
        <figure className={s.editor}>
          <figcaption><Code2 size={18} aria-hidden /> Пример из редактора <span>Python</span></figcaption>
          <pre aria-label="Код программы"><code><span className={s.comment}># Приветствие по имени</span>{'\n'}name = <span className={s.call}>input</span>(){'\n'}<span className={s.call}>print</span>(<span className={s.string}>f&quot;Привет, {'{name}'}!&quot;</span>)</code></pre>
          <details className={s.output} open>
            <summary><Terminal size={16} aria-hidden /> Пример вывода</summary>
            <dl><div><dt>Ввод</dt><dd><code>Амина</code></dd></div><div><dt>Результат</dt><dd><code>Привет, Амина!</code></dd></div></dl>
          </details>
        </figure>
      </section>

      <section className={s.section} aria-labelledby="courses">
        <h2 id="courses">Курсы</h2>
        {courses === undefined ? <div role="alert" className="card card-pad">
          <p>Не удалось загрузить курсы.</p>
          <a href="/" className="btn btn-secondary">Повторить</a>
        </div> : courses.length === 0 ? <p>Курсы пока не опубликованы.</p> : <ul className={s.list}>
          {courses.map(course => (
            <li key={course.slug}>
              <Link href={courseHref(course.slug)} className={s.course}>
                <span className={s.courseIcon}><Braces size={23} aria-hidden /></span>
                <span><strong>{course.title}</strong><small>{course.description}</small></span>
                <span className={s.count}>{course.lessons} {plural(course.lessons, 'урок', 'урока', 'уроков')}</span>
              </Link>
            </li>
          ))}
        </ul>}
      </section>

      <section className={s.section} aria-labelledby="learning">
        <h2 id="learning">Как устроено обучение</h2>
        <ul className={s.features}>
          <li><BookOpen aria-hidden /><h3>Теория с примерами</h3><p>Посмотрите, как работает новая конструкция, и попробуйте её в следующей задаче.</p></li>
          <li><CheckCircle2 aria-hidden /><h3>Проверка решений</h3><p>Сравните свой вывод с примерами и отправьте код на автоматическую проверку.</p></li>
          <li><History aria-hidden /><h3>Прогресс в аккаунте</h3><p>Возвращайтесь к урокам, смотрите результаты и продолжайте с того же места.</p></li>
        </ul>
      </section>

      <section className={s.section} aria-labelledby="faq">
        <h2 id="faq">Частые вопросы</h2>
        <div className={s.faq}>{faq.map(([question, answer]) => (
          <details key={question}><summary>{question}</summary><p>{answer}</p></details>
        ))}</div>
      </section>

      <footer className={s.footer} aria-label="Подвал">
        <IlmhonaLogo />
        <nav aria-label="Ссылки сайта">
          <Link href="/student/course/materials">Об учебных материалах</Link>
          <Link href="/register">Создать аккаунт</Link>
        </nav>
      </footer>
    </div>
  );
}
