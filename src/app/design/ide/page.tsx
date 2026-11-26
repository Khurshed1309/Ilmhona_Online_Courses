import type { CSSProperties } from 'react';
import '@fontsource-variable/inter';
import IdeView from './IdeView';
import { DesignPreviewNotice } from '../shared';


export const metadata = { title: 'Концепт 2 · IDE' };

export default function Page() {
  return (
    <div style={{ '--ide-sans': '"Inter Variable"', '--ide-mono': '"JetBrains Mono Variable"' } as CSSProperties}>
      <DesignPreviewNotice />
      <IdeView />
    </div>
  );
}
