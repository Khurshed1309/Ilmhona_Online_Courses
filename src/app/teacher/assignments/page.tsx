import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function TeacherAssignmentsRedirectPage() {
  return (
    <div className="page page-narrow">
      <div className="card card-pad" style={{ padding: 32 }}>
        <h1 className="h2" style={{ marginBottom: 10 }}>Задачи находятся внутри уроков</h1>
        <p className="muted" style={{ margin: '0 0 24px', fontSize: 15.5, lineHeight: 1.65 }}>
          Отдельного раздела с домашними заданиями нет. Каждая задача — шаг урока с автоматической
          проверкой. Кто и где остановился, видно в матрице, а код решений — в профиле студента.
        </p>
        <div className="row gap-8" style={{ flexWrap: 'wrap' }}>
          <Link href="/teacher/matrix" className="btn btn-primary">Матрица успеваемости <ArrowRight /></Link>
          <Link href="/teacher/students" className="btn btn-secondary">Студенты</Link>
          <Link href="/student/course" className="btn btn-ghost">Материалы уроков</Link>
        </div>
      </div>
    </div>
  );
}
