import { useState } from 'react';
import platformCopy from '@/data/stepik-58852/platform-copy.json';
import type { StepikData } from '@/lib/stepik';
import s from './StepikMaterial.module.css';
import LessonMarkup from './LessonMarkup';

const interfaceNotes: Record<number, string> = {
  5272807: 'Карта относится к сообществу авторов оригинального курса.',
  3915770: 'Это канал авторов курса BEEGEEK.',
  5766211: 'Это блог авторов курса BEEGEEK.',
  1015808: 'Подкаст записан с автором курса BEEGEEK.',
};

export default function StepikMaterial({ html, data }: { html: string; data: StepikData }) {
  const [failed, setFailed] = useState(false);
  const adaptation = (platformCopy as Record<string, string | undefined>)[data.sourceId];
  return <div className={s.material}>
    {interfaceNotes[data.sourceId] && <aside className={s.sourceNote}>{interfaceNotes[data.sourceId]}</aside>}
    {/* Imported HTML is sanitized by seed-stepik.js before storage. */}
    {adaptation ? adaptation.split('\n\n').map((paragraph, index) => <p key={index}>{paragraph}</p>) : <LessonMarkup html={html} onErrorCapture={event => {
      if (event.target instanceof HTMLImageElement) {
        event.target.dataset.failed = '';
        setFailed(true);
      }
    }} />}
    {data.video && <video controls preload="none" playsInline onError={() => setFailed(true)} src={data.video} aria-label="Учебное видео" />}
    {failed && <p className={s.mediaNotice} role="status">Часть медиа не загрузилась. <a href={data.sourceUrl} target="_blank" rel="noreferrer">Открыть исходный материал</a>.</p>}
  </div>;
}
