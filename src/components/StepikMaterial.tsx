import { useState } from 'react';
import Link from 'next/link';
import platformCopy from '@/data/stepik-58852/platform-copy.json';
import type { StepikData } from '@/lib/stepik';
import s from './StepikMaterial.module.css';
import LessonMarkup from './LessonMarkup';

const interfaceNotes: Record<number, string> = {
  5652002: 'Это описание курса BEEGEEK на Stepik. Упомянутые сертификаты и награды относятся к оригинальной площадке.',
  5272807: 'Карта открывается по ссылке в оригинальном материале.',
  3915770: 'Это канал авторов курса BEEGEEK.',
  5766211: 'Это блог авторов курса BEEGEEK.',
  1015807: 'Дискуссия доступна в комментариях к исходному шагу на Stepik.',
  1015808: 'Подкаст записан с автором курса BEEGEEK.',
};

export default function StepikMaterial({ html, data }: { html: string; data: StepikData }) {
  const [failed, setFailed] = useState(false);
  const adaptation = (platformCopy as Record<string, string | undefined>)[data.sourceId];
  return <div className={s.material}>
    {interfaceNotes[data.sourceId] && <aside className={s.sourceNote}>{interfaceNotes[data.sourceId]}</aside>}
    {/* Imported HTML is sanitized by seed-stepik.js before storage. */}
    {adaptation ? <p>{adaptation}</p> : <LessonMarkup html={html} onErrorCapture={event => {
      if (event.target instanceof HTMLImageElement) {
        event.target.dataset.failed = '';
        setFailed(true);
      }
    }} />}
    {data.video && <video controls preload="none" playsInline onError={() => setFailed(true)} src={data.video} aria-label="Оригинальное видео Stepik" />}
    {failed && <p className={s.mediaNotice} role="status">Часть медиа не загрузилась. Откройте исходный шаг на Stepik.</p>}
    <p className={s.sourceLinks}><a href={data.sourceUrl} target="_blank" rel="noreferrer">Оригинал на Stepik ↗</a>
      {' · '}<Link href="/student/course/stepik-attribution">Об учебных материалах</Link></p>
  </div>;
}
