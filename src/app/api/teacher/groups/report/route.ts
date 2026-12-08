import { getCurrentUser } from '@/lib/auth';
import { groupReport } from '@/lib/group-report';
import { toCsv } from '@/lib/csv';

export async function GET() {
  const u = await getCurrentUser();
  if (u?.role !== 'TEACHER') return new Response('Доступ запрещён', { status: 403 });
  const rows = await groupReport(u.userId);
  return new Response(
    toCsv([
      [
        'Группа',
        'Ученики',
        'Активны за сутки',
        'За 7 дней',
        'За 30 дней',
        'Средний балл рейтинга',
        'Попытки',
        'Принято',
      ],
      ...rows.map((r) => [
        r.name,
        r.students,
        r.activeDay,
        r.activeWeek,
        r.activeMonth,
        r.avgPoints,
        r.attempts,
        r.accepted,
      ]),
    ]),
    {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="groups.csv"',
        'Cache-Control': 'private, no-store',
      },
    },
  );
}
