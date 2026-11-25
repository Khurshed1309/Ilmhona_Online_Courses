import type { CSSProperties } from 'react';
import '@fontsource-variable/unbounded';
import PathView from './PathView';
import { DesignPreviewNotice } from '../shared';


export const metadata = { title: 'Концепт 3 · Путь' };

export default function Page() {
  return (
    <div style={{ '--pa-sans': '"Manrope Variable"', '--pa-display': '"Unbounded Variable"', '--pa-mono': '"JetBrains Mono Variable"' } as CSSProperties}>
      <DesignPreviewNotice />
      <PathView />
    </div>
  );
}
