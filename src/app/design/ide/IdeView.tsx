'use client';

import IlmhonaLogo from '@/components/IlmhonaLogo';
import { useState } from 'react';
import {
  BarChart3, Check, ChevronDown, ChevronRight, CircleDot, Files, FileCode2,
  FileText, Flame, GitBranch, Play, Search, Settings, Terminal, X,
} from 'lucide-react';
import {
  bugCode, bugOutput, completedLessons, currentLesson, currentStep, deadlines,
  helloCode, helloOutput, quiz, steps, student, totalLessons, weeks,
} from '../data';
import { Code, DesignSwitcher, useRun } from '../shared';
import s from './ide.module.css';

type Tab = 'welcome' | 'dashboard' | 'lesson';

const tabs: { id: Tab; file: string; icon: typeof FileText }[] = [
  { id: 'welcome', file: 'README.md', icon: FileText },
  { id: 'dashboard', file: 'progress.log', icon: BarChart3 },
  { id: 'lesson', file: 'lesson_07.cpp', icon: FileCode2 },
];

const stepGlyph: Record<string, string> = {
  theory: '§', example: '{}', quiz: '?', code: '>_', final: '★',
};

function blocks(done: number, total: number, width = 12) {
  const filled = Math.round((done / total) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

export default function IdeView() {
  const [tab, setTab] = useState<Tab>('welcome');
  const [openWeek, setOpenWeek] = useState(3);
  const [answer, setAnswer] = useState<number | null>(null);
  const hello = useRun(900);
  const bug = useRun(900);
  const active = tab === 'lesson' ? bug : hello;

  return (
    <div className={s.page}>
      <div className={s.window}>
        {/* Title bar */}
        <div className={s.titlebar}>
          <span className={s.lights}><i /><i /><i /></span>
          <span className={s.titleText}>
            <IlmhonaLogo /> — ~/cpp-для-начинающих/{tabs.find((t) => t.id === tab)!.file}
          </span>
          <span className={s.titleUser}>{student.name} · {student.group}</span>
        </div>

        <div className={s.body}>
          {/* Activity bar */}
          <div className={s.activity}>
            <Files size={20} className={s.actOn} />
            <Search size={20} />
            <GitBranch size={20} />
            <BarChart3 size={20} />
            <span className={s.actSpacer} />
            <Settings size={20} />
          </div>

          {/* Explorer */}
          <aside className={s.explorer}>
            <p className={s.panelHead}>Курс</p>
            {weeks.map((w) => {
              const open = openWeek === w.num;
              const locked = !w.current && w.done === 0;
              return (
                <div key={w.num}>
                  <button className={s.folder} onClick={() => setOpenWeek(open ? 0 : w.num)}>
                    {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className={locked ? s.dim : undefined}>week_0{w.num}</span>
                    {w.done === 3 && <Check size={13} className={s.ok} />}
                    {w.current && <CircleDot size={12} className={s.warn} />}
                  </button>
                  {open && [0, 1, 2].map((i) => {
                    const n = (w.num - 1) * 3 + i + 1;
                    const isCur = n === currentLesson.num;
                    return (
                      <button
                        key={n}
                        className={`${s.file} ${isCur && tab === 'lesson' ? s.fileOn : ''}`}
                        onClick={() => isCur && setTab('lesson')}
                      >
                        <FileCode2 size={13} className={i < w.done ? s.ok : isCur ? s.warn : s.dim} />
                        <span className={i < w.done || isCur ? undefined : s.dim}>
                          lesson_{String(n).padStart(2, '0')}.cpp
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}

            {tab === 'lesson' && (
              <>
                <p className={s.panelHead} style={{ marginTop: 18 }}>Шаги урока</p>
                {steps.map((st, i) => (
                  <div key={i} className={`${s.outlineRow} ${i === currentStep ? s.outlineOn : ''}`}>
                    <span className={`${s.glyph} ${st.done ? s.ok : ''}`}>{st.done ? '✓' : stepGlyph[st.type]}</span>
                    <span className={st.done ? s.dim : undefined}>{st.title}</span>
                  </div>
                ))}
              </>
            )}
          </aside>

          {/* Editor area */}
          <main className={s.main}>
            <div className={s.tabs}>
              {tabs.map((t) => (
                <button key={t.id} className={tab === t.id ? s.tabOn : s.tab} onClick={() => setTab(t.id)}>
                  <t.icon size={14} /> {t.file} <X size={12} className={s.tabX} />
                </button>
              ))}
              <button className={s.runBtn} onClick={active.run} disabled={active.state === 'running'}>
                <Play size={13} /> {active.state === 'running' ? 'Сборка…' : 'Запустить'}
                <kbd>⌘↵</kbd>
              </button>
            </div>

            <div className={s.editor}>
              {tab === 'welcome' && (
                <div className={s.welcome}>
                  <div className={s.welcomeText}>
                    <p className={s.comment}>{'// Учебный центр Ilmhona · 8 недель · 24 урока'}</p>
                    <h1 className={s.h1}>
                      Учись C++ <br />там, где пишут <span className={s.cursor}>код</span>
                    </h1>
                    <p className={s.lead}>
                      Теория, редактор и компилятор в одном окне. Каждая задача проверяется
                      на скрытых тестах за секунды — как в настоящей разработке.
                    </p>
                    <div className={s.cmd}>
                      <span className={s.prompt}>$</span> ilmhona start <span className={s.flag}>--course</span> cpp
                      <button className={s.cmdBtn} onClick={() => setTab('dashboard')}>Начать ↵</button>
                    </div>
                    <div className={s.specs}>
                      <span><b>C++17</b> g++ -O2</span>
                      <span><b>384</b> шага</span>
                      <span><b>24</b> ДЗ с ревью</span>
                    </div>
                  </div>
                  <div className={s.welcomeCode}>
                    <p className={s.fileLabel}>hello.cpp</p>
                    <Code code={helloCode} s={s} numbered />
                  </div>
                </div>
              )}

              {tab === 'dashboard' && (
                <div className={s.dash}>
                  <p className={s.comment}>{`// progress.log — ${student.name}`}</p>
                  <h2 className={s.h2}>Сборка курса: {completedLessons}/{totalLessons} уроков</h2>

                  <button className={s.continue} onClick={() => setTab('lesson')}>
                    <span className={s.contLabel}>▶ продолжить</span>
                    <span className={s.contTitle}>lesson_07.cpp — {currentLesson.title}</span>
                    <span className={s.contMeta}>
                      шаг {currentStep + 1}/{steps.length} · <span className={s.warn}>{blocks(currentStep, steps.length, 16)}</span>
                    </span>
                  </button>

                  <div className={s.dashGrid}>
                    <pre className={s.log}>
                      {weeks.map((w) => {
                        const tag = w.done === 3 ? 'OK  ' : w.current ? 'BUILD' : 'WAIT';
                        const cls = w.done === 3 ? s.ok : w.current ? s.warn : s.dim;
                        return (
                          <div key={w.num}>
                            <span className={cls}>[{tag.padEnd(5)}]</span>{' '}
                            <span className={w.done || w.current ? undefined : s.dim}>
                              week_0{w.num} {w.title.padEnd(26, ' ')}
                            </span>{' '}
                            <span className={cls}>{blocks(w.done, 3)}</span>{' '}
                            <span className={s.dim}>{w.done}/3</span>
                          </div>
                        );
                      })}
                    </pre>

                    <div className={s.todo}>
                      <p className={s.panelHead}>TODO · домашние задания</p>
                      {deadlines.map((d) => (
                        <div key={d.id} className={s.todoRow}>
                          <span className={d.urgent ? s.err : s.warn}>{d.urgent ? 'FIXME' : 'TODO'}</span>
                          <span>{d.id} {d.title}</span>
                          <span className={s.dim}>{d.due}</span>
                        </div>
                      ))}
                      <div className={s.streak}>
                        <Flame size={16} className={s.warn} /> {student.streak} дней подряд без пропусков
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {tab === 'lesson' && (
                <div className={s.lesson}>
                  <article className={s.theory}>
                    <p className={s.crumb}>week_03 › lesson_07 › шаг {currentStep + 1}</p>
                    <h2 className={s.h2}>Ошибка новичков: <code>=</code> против <code>==</code></h2>
                    <p>
                      Одиночный <code>=</code> — это <b>присваивание</b>: он кладёт значение в переменную.
                      Двойной <code>==</code> — это <b>сравнение</b>: он спрашивает, равны ли две величины.
                    </p>
                    <p>
                      Запустите код справа. Компилятор не выдаст ошибку — только предупреждение,
                      которое новички обычно не замечают.
                    </p>
                    <div className={s.callout}>
                      <b>Почему условие истинно?</b> <code>x = 10</code> возвращает 10, а любое
                      ненулевое число в C++ — это <code>true</code>.
                    </div>
                    <div className={s.quiz}>
                      <p>{quiz.question}</p>
                      {quiz.options.map((o, i) => {
                        const st = answer === null ? '' : i === quiz.correct ? s.optOk : i === answer ? s.optErr : '';
                        return (
                          <button key={o} className={`${s.opt} ${st}`} onClick={() => setAnswer(i)}>
                            <span className={s.dim}>{i + 1}.</span> {o}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                  <div className={s.split}>
                    <p className={s.fileLabel}>lesson_07.cpp</p>
                    <Code code={bugCode} s={s} numbered />
                  </div>
                </div>
              )}
            </div>

            {/* Terminal */}
            <div className={s.terminal}>
              <div className={s.termTabs}>
                <span className={s.termOn}><Terminal size={13} /> Терминал</span>
                <span>Тесты</span>
                <span>Проблемы {tab === 'lesson' && <i className={s.badge}>1</i>}</span>
              </div>
              <pre className={s.termBody}>
                <span className={s.dim}>~/cpp $ </span>
                g++ -std=c++17 -O2 -Wall {tab === 'lesson' ? 'lesson_07.cpp' : 'hello.cpp'} && ./a.out
                {'\n'}
                {active.state === 'idle' && <span className={s.dim}>Нажмите «Запустить» или ⌘↵</span>}
                {active.state === 'running' && <span className={s.warn}>Компиляция…</span>}
                {active.state === 'done' && tab === 'lesson' && (
                  <>
                    <span className={s.warn}>
                      lesson_07.cpp:2:7: warning: suggest parentheses around assignment used as truth value [-Wparentheses]
                    </span>
                    {'\n'}{bugOutput}{'\n'}
                    <span className={s.ok}>Процесс завершён · код 0 · 0.004 с</span>
                  </>
                )}
                {active.state === 'done' && tab !== 'lesson' && (
                  <>
                    {helloOutput}{'\n'}
                    <span className={s.ok}>Процесс завершён · код 0 · 0.002 с</span>
                  </>
                )}
              </pre>
            </div>
          </main>
        </div>

        {/* Status bar */}
        <div className={s.status}>
          <span className={s.statusBrand}><GitBranch size={12} /> week-03</span>
          <span><Check size={12} /> {completedLessons}/{totalLessons} уроков</span>
          <span><Flame size={12} /> {student.streak} дн.</span>
          <span className={s.statusRight}>C++17</span>
          <span>UTF-8</span>
          <span>Строка 2, столбец 7</span>
        </div>
      </div>
      <p className={s.footer}>Концепт 2 · «IDE» · JetBrains Mono + Inter · переключайте вкладки в окне</p>
      <DesignSwitcher />
    </div>
  );
}
