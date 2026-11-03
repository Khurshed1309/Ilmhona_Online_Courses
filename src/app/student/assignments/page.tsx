import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function StudentAssignmentsPage() {
  return (
    <div className="page page-narrow">
      <div className="card card-pad" style={{ padding: 32 }}>
        <h1 className="h2" style={{ marginBottom: 10 }}>Задания находятся внутри уроков</h1>
        <p className="muted" style={{ margin: '0 0 24px', fontSize: 15.5, lineHeight: 1.65 }}>
          Отдельного раздела с домашними заданиями нет: задачи — это шаги урока с редактором C++
          и автоматической проверкой. Прогресс сохраняется после каждого решения.
        </p>
        <Link href="/student/course" className="btn btn-primary">
          К списку уроков <ArrowRight />
        </Link>
      </div>
    </div>
  );
}
