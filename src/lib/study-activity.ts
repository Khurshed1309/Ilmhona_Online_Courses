export const STUDY_TIME_ZONE = 'Asia/Dushanbe';
export const ACTIVITY_DAYS = 28;

export type ActivityDay = { date: string; steps: number; submissions: number; today: boolean };
type DailyCounts = { date: string; steps: number; submissions: number };

export function studyDay(now: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: STUDY_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  return ['year', 'month', 'day'].map(part => parts.find(item => item.type === part)?.value).join('-');
}

export function summarizeActivity(rows: DailyCounts[], today: string) {
  const days = new Map(rows.map(row => [row.date, row]));
  const offset = (n: number) => {
    const date = new Date(today + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + n);
    return date.toISOString().slice(0, 10);
  };
  const calendar: ActivityDay[] = Array.from({ length: ACTIVITY_DAYS }, (_, index) => {
    const date = offset(index - ACTIVITY_DAYS + 1);
    return { date, steps: days.get(date)?.steps ?? 0, submissions: days.get(date)?.submissions ?? 0, today: date === today };
  });
  const start = days.has(today) ? 0 : -1;
  let streak = 0;
  while (days.has(offset(start - streak))) streak++;
  return { calendar, streak, today: calendar[calendar.length - 1] };
}
