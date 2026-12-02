'use client';

import IlmhonaLogo from '@/components/IlmhonaLogo';
import { useState } from 'react';
import { ArrowRight, Check, Play } from 'lucide-react';
import {
  bugCode, bugOutput, completedLessons, currentLesson, currentStep, deadlines,
  helloCode, helloOutput, quiz, steps, student, totalLessons, weeks,
} from '../data';
import { Code, DesignSwitcher, useRun } from '../shared';
import s from './notebook.module.css';

const stepKind: Record<string, string> = {
  theory: 'Теория', example: 'Пример', quiz: 'Вопрос', code: 'Задача', final: 'Итог',
};

export default function NotebookView() {
  const hello = useRun();
  const bug = useRun();
  const [answer, setAnswer] = useState<number | null>(null);
  const progress = Math.round(((currentStep) / steps.length) * 100);

  return (
    <div className={s.page}>
      <header className={s.header}>
        <div className={s.wrap}>
          <a className={s.logo} href="#top"><IlmhonaLogo /></a>
          <span className={s.course}>C++ для начинающих</span>
          <nav className={s.nav}>
            <a href="#top">Курс</a>
            <a href="#cabinet">Кабинет</a>
            <a href="#lesson">Урок</a>
          </nav>
          <div className={s.avatar}>ДИ</div>
        </div>
      </header>

      {/* ─── Главная ─── */}
      <section id="top" className={`${s.wrap} ${s.hero}`}>
        <div>
          <p className={s.eyebrow}>Учебный центр Ilmhona · 8 недель · с нуля</p>
          <h1 className={s.h1}>
            Первая программа на&nbsp;C++ <mark className={s.mark}>уже сегодня</mark>
          </h1>
          <p className={s.lead}>
            Спокойная теория простым языком, задачи с мгновенной проверкой
            и преподаватель, который читает ваш код. Опыт программирования не нужен.
          </p>
          <div className={s.actions}>
            <a className={s.btnPrimary} href="#cabinet">Начать обучение <ArrowRight size={16} /></a>
            <a className={s.btnGhost} href="#lesson">Посмотреть урок</a>
          </div>
          <dl className={s.facts}>
            <div><dt>24</dt><dd>урока</dd></div>
            <div><dt>24</dt><dd>домашних задания</dd></div>
            <div><dt>C++17</dt><dd>в браузере</dd></div>
          </dl>
        </div>

        <figure className={s.sheet}>
          <figcaption className={s.sheetCap}>
            <span>hello.cpp</span>
            <button className={s.run} onClick={hello.run} disabled={hello.state === 'running'}>
              <Play size={13} /> {hello.state === 'running' ? 'Компиляция…' : 'Запустить'}
            </button>
          </figcaption>
          <Code code={helloCode} s={s} numbered />
          <div className={s.output}>
            <span className={s.outLabel}>Вывод</span>
            {hello.state === 'done'
              ? <pre>{helloOutput}</pre>
              : <span className={s.outHint}>Нажмите «Запустить» — код скомпилируется на сервере</span>}
          </div>
          <p className={s.note}>← попробуйте поменять текст в кавычках</p>
        </figure>
      </section>

      {/* ─── Кабинет ─── */}
      <section id="cabinet" className={s.band}>
        <div className={s.wrap}>
          <p className={s.eyebrow}>Личный кабинет</p>
          <h2 className={s.h2}>Добрый вечер, {student.name.split(' ')[0]}</h2>

          <div className={s.cabinet}>
            <a href="#lesson" className={s.continue}>
              <span className={s.contMeta}>Продолжить с того места, где остановились</span>
              <span className={s.contTitle}>Урок {currentLesson.num}. {currentLesson.title}</span>
              <span className={s.contStep}>
                Шаг {currentStep + 1} из {steps.length} · {steps[currentStep].title}
              </span>
              <span className={s.bar}><span style={{ width: `${progress}%` }} /></span>
              <span className={s.contGo}>Открыть урок <ArrowRight size={16} /></span>
            </a>

            <aside className={s.margin}>
              <h3 className={s.h3}>Сдать в ближайшие дни</h3>
              <ul className={s.deadlines}>
                {deadlines.map((d) => (
                  <li key={d.id} className={d.urgent ? s.urgent : undefined}>
                    <b>{d.id}</b> {d.title}
                    <span>{d.due}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>

          <div className={s.toc}>
            <div className={s.tocHead}>
              <h3 className={s.h3}>Содержание курса</h3>
              <span className={s.tocCount}>{completedLessons} из {totalLessons} уроков</span>
            </div>
            <ol>
              {weeks.map((w) => (
                <li key={w.num} className={w.current ? s.tocCurrent : w.done === 3 ? s.tocDone : undefined}>
                  <span className={s.tocNum}>Неделя {w.num}</span>
                  <span className={s.tocTitle}>{w.title}</span>
                  <span className={s.leader} />
                  <span className={s.tocState}>
                    {w.done === 3 ? <><Check size={14} /> пройдено</> : w.current ? 'сейчас' : `${w.done}/3`}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ─── Урок ─── */}
      <section id="lesson" className={s.lesson}>
        <aside className={s.outline}>
          <p className={s.outlineHead}>Урок {currentLesson.num}</p>
          <ol>
            {steps.map((st, i) => (
              <li key={i} className={i === currentStep ? s.olCurrent : st.done ? s.olDone : undefined}>
                <span className={s.olKind}>{stepKind[st.type]}</span>
                {st.title}
              </li>
            ))}
          </ol>
        </aside>

        <article className={s.reading}>
          <p className={s.eyebrow}>Неделя {currentLesson.week} · Урок {currentLesson.num} · шаг {currentStep + 1}</p>
          <h2 className={s.h2}>Самая коварная ошибка новичков: <code>=</code> против <code>==</code></h2>
          <p>
            В математике знак «равно» означает одно. В C++ — два разных действия.
            Одиночный <code>=</code> <em>кладёт</em> значение в переменную,
            а двойной <code>==</code> <em>спрашивает</em>, равны ли две величины.
          </p>
          <p>
            Если перепутать их внутри <code>if</code>, программа скомпилируется — и молча
            сделает не то, что вы задумали:
          </p>

          <figure className={s.sheet}>
            <figcaption className={s.sheetCap}>
              <span>пример</span>
              <button className={s.run} onClick={bug.run} disabled={bug.state === 'running'}>
                <Play size={13} /> {bug.state === 'running' ? 'Компиляция…' : 'Запустить'}
              </button>
            </figcaption>
            <Code code={bugCode} s={s} numbered />
            {bug.state === 'done' && (
              <div className={s.output}><span className={s.outLabel}>Вывод</span><pre>{bugOutput}</pre></div>
            )}
          </figure>

          <aside className={s.callout}>
            <b>Почему так?</b> Выражение <code>x = 10</code> записывает 10 в&nbsp;<code>x</code> и возвращает 10.
            Любое число, кроме нуля, C++ считает истиной — поэтому условие выполняется всегда.
          </aside>

          <div className={s.quiz}>
            <p className={s.quizQ}>{quiz.question}</p>
            <div className={s.options}>
              {quiz.options.map((o, i) => {
                const state = answer === null ? '' : i === quiz.correct ? s.right : i === answer ? s.wrong : '';
                return (
                  <button key={o} className={`${s.option} ${state}`} onClick={() => setAnswer(i)}>
                    <span className={s.letter}>{'АБВГ'[i]}</span>{o}
                  </button>
                );
              })}
            </div>
            {answer !== null && (
              <p className={s.feedback}>
                {answer === quiz.correct
                  ? 'Верно. Теперь это сравнение: 7 не равно 10, ветка if пропускается.'
                  : 'Не совсем. С == значение x не меняется, а 7 ≠ 10.'}
              </p>
            )}
          </div>

          <div className={s.pager}>
            <button className={s.btnGhost}>← Шесть операторов сравнения</button>
            <button className={s.btnPrimary}>Следующий шаг <ArrowRight size={16} /></button>
          </div>
        </article>
      </section>

      <footer className={s.footer}>Концепт 1 · «Тетрадь программиста» · Literata + Inter + JetBrains Mono</footer>
      <DesignSwitcher />
    </div>
  );
}
