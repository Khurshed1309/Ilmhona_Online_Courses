export interface StudyCounts {
  allSteps: number;
  availableSteps: number;
  completedAll: number;
  completedAvailable: number;
  allExercises: number;
  completedExercises: number;
  unavailableExercises: number;
  points: number;
  maxPoints: number;
}

export function studyPercent(done: number, total: number): number {
  if (!total) return 0;
  return done === total ? 100 : Math.min(99.9, Math.round(1000 * done / total) / 10);
}

export function combineStudyCounts(items: readonly StudyCounts[]): StudyCounts {
  const result: StudyCounts = { allSteps: 0, availableSteps: 0, completedAll: 0, completedAvailable: 0,
    allExercises: 0, completedExercises: 0, unavailableExercises: 0, points: 0, maxPoints: 0 };
  for (const item of items) {
    for (const key of Object.keys(result) as (keyof StudyCounts)[]) result[key] += item[key];
  }
  return result;
}

export function summarizeStudyCounts(rows: readonly {
  eligible: boolean;
  completed: boolean;
  exercise: boolean;
  score?: number;
  maxScore?: number;
}[]): StudyCounts {
  const counts = combineStudyCounts([]);
  for (const row of rows) {
    counts.allSteps++;
    counts.availableSteps += Number(row.eligible);
    counts.completedAll += Number(row.completed);
    counts.completedAvailable += Number(row.eligible && row.completed);
    counts.allExercises += Number(row.exercise);
    counts.completedExercises += Number(row.exercise && row.completed);
    counts.unavailableExercises += Number(row.exercise && !row.eligible);
    counts.points += row.completed ? row.score ?? 0 : 0;
    counts.maxPoints += row.maxScore ?? 0;
  }
  return counts;
}
