'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { tokenize } from './data';
import sw from './switcher.module.css';

type Styles = Record<string, string>;

export function Code({ code, s, numbered }: { code: string; s: Styles; numbered?: boolean }) {
  return (
    <pre className={s.code} tabIndex={0}>
      {code.split('\n').map((line, i) => (
        <div key={i} className={s.codeLine}>
          {numbered && <span className={s.ln}>{i + 1}</span>}
          <span>
            {line === '' ? ' ' : tokenize(line).map((t, j) => (
              <span key={j} className={s[t.cls]}>{t.text}</span>
            ))}
          </span>
        </div>
      ))}
    </pre>
  );
}

// Имитация компиляции: в макетах сервер не вызывается.
export function useRun(delay = 700) {
  const [state, setState] = useState<'idle' | 'running' | 'done'>('idle');
  const run = () => {
    setState('running');
    setTimeout(() => setState('done'), delay);
  };
  return { state, run };
}

const concepts = [
  { href: '/design/notebook', label: '1 · Тетрадь' },
  { href: '/design/ide', label: '2 · IDE' },
  { href: '/design/path', label: '3 · Путь' },
];

export function DesignSwitcher() {
  const pathname = usePathname();
  return (
    <nav className={sw.bar} aria-label="Концепты дизайна">
      <Link href="/design" className={sw.home}>Концепты</Link>
      {concepts.map((c) => (
        <Link key={c.href} href={c.href} className={pathname === c.href ? sw.active : sw.link}>
          {c.label}
        </Link>
      ))}
    </nav>
  );
}

export function DesignPreviewNotice() {
  return (
    <aside className={sw.previewNotice} aria-label="Демонстрационный режим">
      <span><strong>Демо дизайна.</strong> Результаты запуска показаны для примера. Код не выполняется, прогресс не сохраняется.</span>
      <Link href="/student/course">К настоящим урокам</Link>
    </aside>
  );
}
