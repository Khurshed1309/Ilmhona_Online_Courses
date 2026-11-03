import Link from 'next/link';
import { Check, Trophy } from 'lucide-react';
import s from './WeekPath.module.css';

export interface PathWeek {
  num: number;
  title: string;
  done: number;
  total: number;
  current?: boolean;
  href?: string;
}

// Горизонтальное положение узлов, % ширины: дорожка петляет, но остаётся читаемой сверху вниз.
const X = [50, 68, 74, 60, 40, 26, 32, 50];
const ROW = 118;
const TOP = 72; // запас сверху под табличку «Ты здесь»

export default function WeekPath({ weeks, showProgress = true }: { weeks: PathWeek[]; showProgress?: boolean }) {
  const height = TOP * 2 + ROW * (weeks.length - 1);
  const x = (i: number) => X[i % X.length];
  const point = (i: number) => `${x(i)} ${TOP + i * ROW}`;
  const line = weeks.map((_, i) => `${i === 0 ? 'M' : 'L'} ${point(i)}`).join(' ');

  const lastDone = weeks.reduce((acc, w, i) => (w.total > 0 && w.done >= w.total ? i : acc), -1);
  // Пройденный участок тянется до текущей недели, если она идёт сразу за пройденными.
  const reached = weeks.findIndex((w) => w.current);
  const doneTo = Math.max(lastDone, reached > 0 && reached === lastDone + 1 ? reached : lastDone);
  const doneLine = weeks.slice(0, doneTo + 1).map((_, i) => `${i === 0 ? 'M' : 'L'} ${point(i)}`).join(' ');

  return (
    <div className={s.map} style={{ height }}>
      <svg className={s.svg} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
        <path d={line} className={s.lineTodo} />
        {doneTo > 0 && <path d={doneLine} className={s.lineDone} />}
      </svg>

      {weeks.map((w, i) => {
        const complete = w.total > 0 && w.done >= w.total;
        const isBoss = i === weeks.length - 1;
        const state = `${complete ? s.done : w.current ? s.current : s.todo} ${isBoss && !complete && !w.current ? s.boss : ''}`;
        const left = x(i) > 55;
        const top = TOP + i * ROW;
        const node = (
          <>
            {w.current && <span className={s.here}>Ты здесь</span>}
            {complete ? <Check size={26} strokeWidth={3} /> : isBoss && !w.current ? <Trophy size={26} /> : <span>{w.num}</span>}
          </>
        );

        return (
          <div key={w.num}>
            {w.href ? (
              <Link href={w.href} className={`${s.node} ${state}`} style={{ left: `${x(i)}%`, top }} aria-label={`Неделя ${w.num}`}>
                {node}
              </Link>
            ) : (
              <span className={`${s.node} ${state}`} style={{ left: `${x(i)}%`, top }}>{node}</span>
            )}
            <div
              className={`${s.label} ${left ? s.labelLeft : ''}`}
              style={
                left
                  ? { right: `calc(${100 - x(i)}% + 46px)`, width: `min(220px, calc(${x(i)}% - 52px))`, top }
                  : { left: `calc(${x(i)}% + 46px)`, width: `min(220px, calc(${100 - x(i)}% - 52px))`, top }
              }
            >
              <span className={s.week}>Неделя {w.num}</span>
              <span className={s.title}>{w.title}</span>
              {showProgress && (
                <span className="stars" aria-label={`${w.done} из ${w.total} уроков`}>
                  {Array.from({ length: w.total }, (_, k) => <i key={k} className={k < w.done ? 'on' : undefined} />)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
