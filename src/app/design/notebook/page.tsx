import { Inter, JetBrains_Mono, Literata } from 'next/font/google';
import NotebookView from './NotebookView';

const serif = Literata({ subsets: ['latin', 'cyrillic'], variable: '--nb-serif', display: 'swap' });
const sans = Inter({ subsets: ['latin', 'cyrillic'], variable: '--nb-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], variable: '--nb-mono', display: 'swap' });

export const metadata = { title: 'Концепт 1 · Тетрадь программиста' };

export default function Page() {
  return (
    <div className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <NotebookView />
    </div>
  );
}
