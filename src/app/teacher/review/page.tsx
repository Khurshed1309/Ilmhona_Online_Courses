import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { submissionStatus } from '@/lib/status';
import { submissionsOf } from '@/lib/teacher-scope';
import styles from './reviews.module.css';

const localDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Dushanbe' });

export default async function TeacherReviewsPage() {
  const user = await getCurrentUser();
  if (user?.role !== 'TEACHER') redirect('/login');
  const submissions = await db.submission.findMany({
    where: submissionsOf(user.userId),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
    select: {
      id: true, status: true, createdAt: true,
      student: { select: { name: true } },
      assignment: { select: { title: true } },
      step: { select: { title: true } },
    },
  });

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="h1">Проверка решений</h1>
          <p>Последние 50 отправок из ваших групп</p>
        </div>
      </header>
      {submissions.length ? (
        <ul className={styles.submissions}>
          {submissions.map(submission => {
            const status = submissionStatus(submission.status);
            return (
              <li key={submission.id} className={`card ${styles.submission}`}>
                <div>
                  <Link href={`/teacher/review/${submission.id}`} prefetch={false}>
                    {submission.assignment?.title ?? submission.step?.title ?? 'Решение'}
                  </Link>
                  <div className="muted">{submission.student.name} · {localDate.format(submission.createdAt)}</div>
                </div>
                <span className={`tag ${status.tag}`}>{status.label}</span>
              </li>
            );
          })}
        </ul>
      ) : <p className="empty">В ваших группах пока нет отправок.</p>}
    </div>
  );
}
