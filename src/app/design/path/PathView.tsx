'use client';

import IlmhonaLogo from '@/components/IlmhonaLogo';
import { useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, Check, Flame, Lock, Play, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import {
  bugCode, bugOutput, completedLessons, currentLesson, currentStep, deadlines,
  helloCode, helloOutput, quiz, steps, student, totalLessons, weeks,
} from '../data';
import { Code, DesignSwitcher, useRun } from '../shared';
import s from './path.module.css';

// Горизонтальные позиции узлов карты, % от ширины.
const nodeX = [50, 72, 80, 64, 36, 20, 28, 50];
const ROW = 124;
const TOP = 50;

const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const activeDays = 5;

export default function PathView() {
  const hello = useRun();
  const bug = useRun();
  const [answer, setAnswer] = useState<number | null>(null);
  const [xp, setXp] = useState(student.xp);
  const level = 4;
  const levelProgress = ((xp % 500) / 500) * 100;

  const choose = (i: number) => {
    if (answer !== null) return;
    setAnswer(i);
    if (i === quiz.correct) {
      setXp((v) => v + 20);
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.7 }, colors: ['#00a8e8', '#ffc93c', '#2ec4b6', '#7c5cff'] });
    }
  };

  const pathD = nodeX
    .map((x, i) => `${i === 0 ? 'M' : 'L'} ${x} ${TOP + i * ROW}`)
    .join(' ');

  return (
    <div className={s.page}>
      <header className={s.header}>
        <div className={s.wrap}>
          <a className={s.logo} href="#top"><IlmhonaLogo /></a>
          <nav className={s.nav}>
            <a href="#map">Карта</a>
            <a href="#lesson">Урок</a>
          </nav>
          <div className={s.chips}>
            <span className={`${s.chip} ${s.chipFire}`}><Flame size={16} /> {student.streak}</span>
            <span className={`${s.chip} ${s.chipXp}`}><Zap size={16} /> {xp}</span>
            <span className={s.level}>
              <b>{level}</b>
              <span className={s.levelBar}><span style={{ width: `${levelProgress}%` }} /></span>
            </span>
          </div>
        </div>
      </header>

      {/* ─── Главная ─── */}
      <section id="top" className={`${s.wrap} ${s.hero}`}>
        <div>
          <span className={s.pill}><Sparkles size={14} /> Курс для тех, кто начинает с нуля</span>
          <h1 className={s.h1}>
            8 недель.<br />24 уровня.<br /><span>Первая своя программа.</span>
          </h1>
          <p className={s.lead}>
            Проходи C++ как игру: короткие шаги, мгновенная проверка, очки за каждую решённую задачу
            и итоговый проект в конце пути.
          </p>
          <div className={s.actions}>
            <a href="#map" className={s.btnBig}>Начать путь <ArrowRight size={18} /></a>
            <a href="#lesson" className={s.btnSoft}>Попробовать урок</a>
          </div>
        </div>

        <div className={s.quest}>
          <div className={s.questHead}>
            <span className={s.questTag}>Уровень 1 · Квест</span>
            <span className={s.reward}><Zap size={14} /> +10 XP</span>
          </div>
          <p className={s.questTitle}>Поздоровайся с миром</p>
          <div className={s.codeBox}>
            <Code code={helloCode} s={s} />
          </div>
          <button className={s.btnRun} onClick={hello.run} disabled={hello.state === 'running'}>
            <Play size={16} /> {hello.state === 'running' ? 'Компилируем…' : 'Запустить код'}
          </button>
          {hello.state === 'done' && (
            <div className={s.success}>
              <Check size={18} /> <span><b>{helloOutput}</b> — квест пройден!</span>
            </div>
          )}
        </div>
      </section>

      {/* ─── Карта ─── */}
      <section id="map" className={s.mapSection}>
        <div className={`${s.wrap} ${s.mapGrid}`}>
          <div>
            <h2 className={s.h2}>Твой путь</h2>
            <p className={s.sub}>{completedLessons} из {totalLessons} уровней пройдено</p>
            <div className={s.map} style={{ height: TOP * 2 + ROW * (weeks.length - 1) }}>
              <svg className={s.mapLine} viewBox={`0 0 100 ${TOP * 2 + ROW * (weeks.length - 1)}`} preserveAspectRatio="none">
                <path d={pathD} className={s.lineAll} />
                <path d={nodeX.slice(0, 3).map((x, i) => `${i === 0 ? 'M' : 'L'} ${x} ${TOP + i * ROW}`).join(' ')} className={s.lineDone} />
              </svg>
              {weeks.map((w, i) => {
                const done = w.done === 3;
                const last = i === weeks.length - 1;
                const state = done ? s.nodeDone : w.current ? s.nodeCur : s.nodeLocked;
                const labelLeft = nodeX[i] > 55;
                return (
                  <div key={w.num} className={s.nodeWrap} style={{ left: `${nodeX[i]}%`, top: TOP + i * ROW }}>
                    {w.current && <span className={s.here}>Ты здесь</span>}
                    <a href={w.current ? '#lesson' : undefined} className={`${s.node} ${state} ${last ? s.nodeBoss : ''}`}>
                      {done ? <Check size={30} strokeWidth={3} /> : last ? <Trophy size={28} /> : w.current ? <span className={s.nodeNum}>{w.num}</span> : <Lock size={22} />}
                    </a>
                    <div className={`${s.label} ${labelLeft ? s.labelLeft : ''}`}>
                      <b>Неделя {w.num}</b>
                      <span>{w.title}</span>
                      <span className={s.stars}>
                        {[0, 1, 2].map((k) => <i key={k} className={k < w.done ? s.starOn : undefined} />)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <aside className={s.side}>
            <a href="#lesson" className={s.daily}>
              <span className={s.dailyTag}>Задание дня</span>
              <span className={s.dailyTitle}>Урок {currentLesson.num}. {currentLesson.title}</span>
              <span className={s.dailyBar}><span style={{ width: `${(currentStep / steps.length) * 100}%` }} /></span>
              <span className={s.dailyMeta}>
                <span>Шаг {currentStep + 1} из {steps.length}</span>
                <span><Zap size={14} /> +120 XP</span>
              </span>
              <span className={s.btnBig}>Продолжить <ArrowRight size={18} /></span>
            </a>

            <div className={s.card}>
              <div className={s.cardHead}><Flame size={18} className={s.fire} /> <b>{student.streak} дней подряд</b></div>
              <div className={s.days}>
                {weekDays.map((d, i) => (
                  <span key={d} className={i < activeDays ? s.dayOn : i === activeDays ? s.dayToday : s.day}>
                    {i < activeDays ? <Flame size={16} /> : d}
                  </span>
                ))}
              </div>
              <p className={s.hint}>Пройди один шаг сегодня, чтобы не потерять серию</p>
            </div>

            <div className={s.card}>
              <div className={s.cardHead}><Swords size={18} className={s.boss} /> <b>Боссы недели</b></div>
              {deadlines.map((d) => (
                <div key={d.id} className={s.bossRow}>
                  <span className={s.bossId}>{d.id}</span>
                  <span className={s.bossTitle}>{d.title}</span>
                  <span className={d.urgent ? s.bossUrgent : s.bossDue}>{d.due}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* ─── Урок ─── */}
      <section id="lesson" className={s.wrap}>
        <div className={s.track}>
          {steps.map((st, i) => (
            <span
              key={i}
              title={st.title}
              className={`${s.dot} ${st.done ? s.dotDone : i === currentStep ? s.dotCur : ''} ${st.type === 'quiz' ? s.dotQuiz : st.type === 'code' ? s.dotCode : ''}`}
            >
              {st.done ? <Check size={14} strokeWidth={3} /> : st.type === 'quiz' ? '?' : st.type === 'code' ? '>_' : st.type === 'final' ? <Trophy size={13} /> : i + 1}
            </span>
          ))}
        </div>

        <div className={s.lessonCard}>
          <span className={s.questTag}>Урок {currentLesson.num} · шаг {currentStep + 1}</span>
          <h2 className={s.h2}>Ловушка: <code>=</code> или <code>==</code>?</h2>
          <div className={s.compare}>
            <div className={s.cmpA}>
              <code>=</code>
              <b>кладёт</b>
              <span>значение в переменную</span>
            </div>
            <div className={s.cmpB}>
              <code>==</code>
              <b>спрашивает</b>
              <span>равны ли две величины</span>
            </div>
          </div>
          <p className={s.text}>Новички часто путают их внутри <code>if</code>. Запусти и посмотри, что получится:</p>

          <div className={s.codeBox}>
            <Code code={bugCode} s={s} />
          </div>
          <button className={s.btnRun} onClick={bug.run} disabled={bug.state === 'running'}>
            <Play size={16} /> {bug.state === 'running' ? 'Компилируем…' : 'Запустить'}
          </button>
          {bug.state === 'done' && (
            <div className={s.trap}>
              <pre>{bugOutput}</pre>
              <p>Ловушка сработала: <code>x = 10</code> записал 10, и условие всегда истинно.</p>
            </div>
          )}

          <div className={s.quiz}>
            <p className={s.quizQ}>{quiz.question}</p>
            <div className={s.options}>
              {quiz.options.map((o, i) => {
                const st = answer === null ? '' : i === quiz.correct ? s.optOk : i === answer ? s.optErr : s.optDim;
                return (
                  <button key={o} className={`${s.opt} ${st}`} onClick={() => choose(i)}>{o}</button>
                );
              })}
            </div>
            {answer !== null && (
              <div className={answer === quiz.correct ? s.fbOk : s.fbErr}>
                {answer === quiz.correct
                  ? <><b>Отлично! +20 XP</b> С == значение x не меняется: 7 ≠ 10.</>
                  : <><b>Почти!</b> С == мы только сравниваем, x остаётся 7.</>}
                <button className={s.btnBig}>Дальше <ArrowRight size={18} /></button>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer className={s.footer}>Концепт 3 · «Путь» · Unbounded + Manrope · правильный ответ в тесте даёт XP</footer>
      <DesignSwitcher />
    </div>
  );
}
