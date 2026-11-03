import Link from 'next/link';
import { ArrowRight, BookOpen, Grid3X3, Sparkles, Terminal, Zap } from 'lucide-react';
import WeekPath from '@/components/WeekPath';
import HeroQuest from './HeroQuest';
import s from './home.module.css';

const weeks = [
  'Знакомство с C++',
  'Переменные и типы данных',
  'Условные конструкции',
  'Циклы',
  'Функции',
  'Массивы и строки',
  'Закрепление и алгоритмика',
  'Итоговый проект',
].map((title, i) => ({ num: i + 1, title, done: 0, total: 3 }));

const pillars = [
  {
    icon: Terminal,
    tile: '',
    title: 'Редактор и песочница C++17',
    text: 'Компиляция кода через GCC прямо в браузере, автоматическая проверка решений на скрытых тестах за секунды.',
  },
  {
    icon: BookOpen,
    tile: 'tile-mint',
    title: '24 интерактивные темы',
    text: 'Каждый урок — 16 шагов: теория с аналогиями, разбор примеров, задачи с автотестами и мини-квиз.',
  },
  {
    icon: Grid3X3,
    tile: 'tile-violet',
    title: 'Сводная матрица успеваемости',
    text: 'Преподаватель видит все 384 этапа для каждого студента, его код и место, где он остановился.',
  },
];

export default function HomePage() {
  return (
    <div className={s.home}>
      <section className={s.heroBand}>
        <div className={`page ${s.hero}`}>
          <div>
            <span className={s.pill}><Sparkles size={15} /> Курс для тех, кто начинает с нуля</span>
            <h1 className={s.title}>
              8 недель.<br />24 уровня.<br /><span>Первая своя программа.</span>
            </h1>
            <p className={s.lead}>
              Проходи C++ как игру: короткие шаги, мгновенная проверка, очки за каждую
              решённую задачу и итоговый проект в конце пути.
            </p>
            <div className={s.actions}>
              <Link href="/register" className="btn btn-primary btn-lg">
                Начать путь <ArrowRight />
              </Link>
              <Link href="/login" className="btn btn-secondary btn-lg">Войти</Link>
            </div>
            <div className={s.badge}>
              <Zap size={15} /> 2 месяца · 8 недель · 24 темы · 384 интерактивных этапа
            </div>
          </div>

          <HeroQuest />
        </div>
      </section>

      <section className={`page ${s.pillars}`}>
        {pillars.map((p) => (
          <div key={p.title} className={`card card-pad ${s.pillar}`}>
            <span className={`icon-tile ${p.tile}`}><p.icon /></span>
            <h3 className="h2">{p.title}</h3>
            <p>{p.text}</p>
          </div>
        ))}
      </section>

      <section className={s.programBand}>
        <div className={`page ${s.program}`}>
          <div className={s.programText}>
            <span className="eyebrow">Программа курса</span>
            <h2 className="h1">Твой путь из восьми недель</h2>
            <p>
              Каждую неделю — три урока-уровня по одной теме. Проходи шаги, собирай звёзды
              и XP, а в конце пути тебя ждёт финальный босс — итоговый проект.
            </p>
            <p>
              Прогресс сохраняется после каждого шага: можно остановиться в любом месте
              и продолжить с того же шага.
            </p>

            <div className={`card card-pad ${s.demo}`}>
              <b><Sparkles size={16} /> Попробовать без регистрации</b>
              <div className={s.demoLinks}>
                <Link href="/login?demo=student" className={`btn btn-sm ${s.demoStudent}`}>Войти как студент</Link>
                <Link href="/login?demo=teacher" className={`btn btn-sm ${s.demoTeacher}`}>Войти как преподаватель</Link>
              </div>
            </div>
          </div>

          <div>
            <WeekPath weeks={weeks} showProgress={false} />
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        ilm<span>hona</span> · Курс «C++ для начинающих»
      </footer>
    </div>
  );
}
