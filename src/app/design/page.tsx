import IlmhonaLogo from '@/components/IlmhonaLogo';
import Link from 'next/link';
import s from './index.module.css';

export const metadata = { title: 'Концепты дизайна · Ilmhona' };

const concepts = [
  {
    href: '/design/notebook',
    n: '01',
    title: 'Тетрадь программиста',
    desc: 'Бумага, чернила и засечки. Спокойное чтение теории, код как иллюстрация в учебнике. Снижает тревожность у новичков.',
    swatch: ['#f7f3ea', '#1f1c17', '#ffe58a', '#0277b6'],
    fonts: 'Literata · Inter · JetBrains Mono',
  },
  {
    href: '/design/ide',
    n: '02',
    title: 'IDE',
    desc: 'Платформа как окно редактора кода: дерево уроков, вкладки, терминал и строка статуса. Ощущение настоящей разработки.',
    swatch: ['#070a10', '#10161f', '#00a8e8', '#3fb950'],
    fonts: 'JetBrains Mono · Inter',
  },
  {
    href: '/design/path',
    n: '03',
    title: 'Путь',
    desc: 'Карта из 8 недель, XP, уровни, серия дней и «боссы» вместо дедлайнов. Максимум мотивации для школьников и студентов.',
    swatch: ['#f2f6fb', '#0b2545', '#00a8e8', '#ffc93c'],
    fonts: 'Unbounded · Manrope',
  },
];

export default function DesignIndex() {
  return (
    <div className={s.page}>
      <div className={s.inner}>
        <p className={s.logo}><IlmhonaLogo /></p>
        <h1 className={s.h1}>Три концепта дизайна</h1>
        <p className={s.lead}>
          Один и тот же контент (главная, кабинет студента, урок 7 «= против ==») в трёх визуальных направлениях.
          Кнопки «Запустить» и тесты работают как демо.
        </p>
        <div className={s.grid}>
          {concepts.map((c) => (
            <Link key={c.href} href={c.href} className={s.card}>
              <span className={s.preview} style={{ background: c.swatch[0] }}>
                {c.swatch.slice(1).map((col) => <i key={col} style={{ background: col }} />)}
              </span>
              <span className={s.num}>{c.n}</span>
              <span className={s.title}>{c.title}</span>
              <span className={s.desc}>{c.desc}</span>
              <span className={s.fonts}>{c.fonts}</span>
            </Link>
          ))}
        </div>
        <Link href="/" className={s.back}>← Текущая версия платформы</Link>
      </div>
    </div>
  );
}
