import type { CSSProperties } from 'react';
import { studyPercent } from '@/lib/study-metrics';

export default function LearningRing({ done, total, label }: { done: number; total: number; label: string }) {
  const percent = done < total ? Math.min(99, Math.round(studyPercent(done, total))) : Math.round(studyPercent(done, total));
  return <span className="learning-ring" style={{ '--completion': percent + '%' } as CSSProperties}
    role="img" aria-label={label + ' · ' + done + ' из ' + total}>
    <span aria-hidden>{percent}%</span>
  </span>;
}
