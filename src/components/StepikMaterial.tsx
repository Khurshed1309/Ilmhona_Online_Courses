import { useState } from 'react';
import type { StepikData } from '@/lib/stepik';
import s from './StepikMaterial.module.css';
import LessonMarkup from './LessonMarkup';

export default function StepikMaterial({ html, data }: { html: string; data: StepikData }) {
  const [failed, setFailed] = useState(false);
  return <div className={s.material}>
    {/* Imported HTML is sanitized by seed-stepik.js before storage. */}
    <LessonMarkup html={html} onErrorCapture={event => {
      if (event.target instanceof HTMLImageElement) {
        event.target.dataset.failed = '';
        setFailed(true);
      }
    }} />
    {data.video?.startsWith('/learning-media/') && <video controls preload="none" playsInline onError={() => setFailed(true)} src={data.video} aria-label="Учебное видео" />}
    {failed && <p className={s.mediaNotice} role="status">Часть медиа не загрузилась. Обновите страницу или проверьте соединение.</p>}
  </div>;
}
