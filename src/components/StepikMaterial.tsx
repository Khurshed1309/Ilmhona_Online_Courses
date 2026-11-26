import Link from 'next/link';
import type { StepikData } from '@/lib/stepik';
import s from './StepikMaterial.module.css';

const interfaceNotes: Record<number, string> = {
  5652002: 'Это описание курса BEEGEEK на Stepik. Упомянутые сертификаты и награды относятся к оригинальной площадке.',
  1015801: 'В Ilmhona порядок уроков показан в меню «Содержание курса».',
  1015802: 'Правила ниже относятся к сообществу оригинального курса на Stepik.',
  5272807: 'Карта открывается по ссылке в оригинальном материале.',
  3915770: 'Это канал авторов курса BEEGEEK.',
  5766211: 'Это блог авторов курса BEEGEEK.',
  1015807: 'Дискуссия доступна в комментариях к исходному шагу на Stepik.',
  1015808: 'Подкаст записан с автором курса BEEGEEK.',
};

export default function StepikMaterial({ html, data }: { html: string; data: StepikData }) {
  return <div className={`md-content ${s.material}`}>
    {interfaceNotes[data.sourceId] && <aside className={s.sourceNote}>{interfaceNotes[data.sourceId]}</aside>}
    {/* Imported HTML is sanitized by seed-stepik.js before storage. */}
    <div dangerouslySetInnerHTML={{ __html: html }} />
    {data.video && <video controls preload="none" playsInline src={data.video} aria-label="Оригинальное видео Stepik" />}
    <p><a href={data.sourceUrl} target="_blank" rel="noreferrer">Оригинал на Stepik ↗</a>
      {' · '}<Link href="/student/course/stepik-attribution">Об учебных материалах</Link></p>
  </div>;
}
