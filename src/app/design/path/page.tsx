import { JetBrains_Mono, Manrope, Unbounded } from 'next/font/google';
import PathView from './PathView';

const display = Unbounded({ subsets: ['latin', 'cyrillic'], variable: '--pa-display', display: 'swap' });
const sans = Manrope({ subsets: ['latin', 'cyrillic'], variable: '--pa-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], variable: '--pa-mono', display: 'swap' });

export const metadata = { title: 'Концепт 3 · Путь' };

export default function Page() {
  return (
    <div className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <PathView />
    </div>
  );
}
