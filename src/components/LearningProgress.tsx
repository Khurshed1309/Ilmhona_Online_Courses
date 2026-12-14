import { studyPercent } from '@/lib/study-metrics';

export default function LearningProgress({ done, total, label }: { done: number; total: number; label: string }) {
  const percent = done < total ? Math.min(99, Math.round(studyPercent(done, total))) : Math.round(studyPercent(done, total));

  return (
    <span className="learning-progress">
      <progress value={percent} max={100} aria-label={label + ' · ' + done + ' из ' + total} />
      <span aria-hidden>{percent}%</span>
    </span>
  );
}
