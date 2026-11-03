import { Inter, JetBrains_Mono } from 'next/font/google';
import IdeView from './IdeView';

const sans = Inter({ subsets: ['latin', 'cyrillic'], variable: '--ide-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], variable: '--ide-mono', display: 'swap' });

export const metadata = { title: 'Концепт 2 · IDE' };

export default function Page() {
  return (
    <div className={`${sans.variable} ${mono.variable}`}>
      <IdeView />
    </div>
  );
}
