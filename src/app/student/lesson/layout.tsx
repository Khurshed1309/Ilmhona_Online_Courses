import type { ReactNode } from 'react';
import LessonPlayer from './[id]/LessonPlayer';

export default function LessonLayout({ children }: { children: ReactNode }) {
  return <><LessonPlayer />{children}</>;
}
