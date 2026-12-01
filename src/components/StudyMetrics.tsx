import { studyPercent, type StudyCounts } from '@/lib/study-metrics';

const format = new Intl.NumberFormat('ru', { maximumFractionDigits: 1 });

export default function StudyMetrics({ study }: { study?: StudyCounts }) {
  if (!study?.allSteps) return null;
  const pending = study.allSteps - study.availableSteps;
  return (
    <span style={{ display: 'grid', gap: 3, fontSize: '0.875rem' }}>
      <span><b>Общий прогресс {format.format(studyPercent(study.completedAll, study.allSteps))}%</b> · {study.completedAll} из {study.allSteps} шагов</span>
      {pending > 0 && <span>Доступные шаги: {study.completedAvailable} из {study.availableSteps} · без проверки: {pending}</span>}
      <span>Задания: {study.completedExercises} выполнено, {study.allExercises - study.completedExercises} осталось · баллы: {study.points} из {study.maxPoints}</span>
    </span>
  );
}
