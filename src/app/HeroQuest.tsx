'use client';

import { useState } from 'react';
import { Check, Play, Zap } from 'lucide-react';
import s from './home.module.css';

// [текст, тип токена] — простая ручная подсветка для статичного примера
const helloLines: [string, ('kw' | 'str' | 'numTok')?][][] = [
  [['#include', 'kw'], [' <iostream>']],
  [],
  [['int', 'kw'], [' main() {']],
  [['    std::cout << '], ['"Salom, Ilmhona!\\n"', 'str'], [';']],
  [['    '], ['return', 'kw'], [' '], ['0', 'numTok'], [';']],
  [['}']],
];

// Карточка-квест на главной. Это витрина: вывод программы известен заранее, сервер не вызывается.
export default function HeroQuest() {
  const [state, setState] = useState<'idle' | 'running' | 'done'>('idle');

  const run = () => {
    setState('running');
    setTimeout(() => setState('done'), 700);
  };

  return (
    <div className={s.quest}>
      <div className={s.questHead}>
        <span className="tag tag-violet">Уровень 1 · Квест</span>
        <span className={s.reward}><Zap size={15} /> +10 XP</span>
      </div>
      <p className={s.questTitle}>Поздоровайся с миром</p>
      <pre className={s.code}>
        {helloLines.map((parts, i) => (
          <div key={i}>
            <span className={s.ln}>{i + 1}</span>
            {parts.map(([text, tok], j) => (
              <span key={j} className={tok ? s[tok] : undefined}>{text}</span>
            ))}
          </div>
        ))}
      </pre>
      <button className={`btn btn-success btn-lg btn-block ${s.runBtn}`} onClick={run} disabled={state === 'running'}>
        <Play /> {state === 'running' ? 'Компилируем…' : 'Запустить код'}
      </button>
      {state === 'done' && (
        <div className={`${s.success} animate-pop`}>
          <Check size={18} /> <span><b>Salom, Ilmhona!</b> — квест пройден!</span>
        </div>
      )}
    </div>
  );
}
