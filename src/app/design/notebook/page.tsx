import type { CSSProperties } from 'react';
import '@fontsource-variable/inter';
import '@fontsource-variable/literata';
import NotebookView from './NotebookView';
import { DesignPreviewNotice } from '../shared';


export const metadata = { title: 'Концепт 1 · Тетрадь программиста' };

export default function Page() {
  return (
    <div style={{ '--nb-sans': '"Inter Variable"', '--nb-serif': '"Literata Variable"', '--nb-mono': '"JetBrains Mono Variable"' } as CSSProperties}>
      <DesignPreviewNotice />
      <NotebookView />
    </div>
  );
}
