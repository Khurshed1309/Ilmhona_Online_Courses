'use client';

import { useEffect, useState } from 'react';
import type { ExamInfo } from '@/lib/exam';

export default function ExamClock({ exam, onExpire }: { exam: ExamInfo; onExpire: () => void }) {
  const budget = exam.expiresAt ? Date.parse(exam.expiresAt) - Date.parse(exam.serverNow) : 0;
  const [remaining, setRemaining] = useState(Math.max(0, Math.ceil(budget / 1000)));

  useEffect(() => {
    const start = Date.now();
    const monotonicStart = performance.now();
    let expired = false;
    const tick = () => {
      if (expired) return;
      const elapsed = Math.max(Date.now() - start, performance.now() - monotonicStart);
      const left = Math.max(0, Math.ceil((budget - elapsed) / 1000));
      setRemaining(left);
      if (!left) { expired = true; onExpire(); }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [budget, onExpire]);

  const time = [Math.floor(remaining / 3600), Math.floor(remaining / 60) % 60, remaining % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
  return <span role="timer" aria-label="До окончания итоговой работы" className="num">{time}</span>;
}
