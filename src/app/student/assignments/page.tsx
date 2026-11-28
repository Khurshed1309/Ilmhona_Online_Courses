import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function StudentAssignmentsPage() {
  return (
    <div className="page page-narrow">
      <div className="card card-pad homework-overview" style={{ padding: 32 }}>
        <h1 className="h2" style={{ marginBottom: 10 }}>Задания находятся внутри уроков</h1>
        <p className="muted" style={{ margin: '0 0 24px', fontSize: 15.5, lineHeight: 1.65 }}>
          Откройте нужный урок и выберите задачу. В курсе Python задачи для самостоятельной работы находятся в разделах «Практика» и «Домашнее задание» внутри урока.
        </p>
        <Link href="/student/dashboard" className="btn btn-primary">
          К списку уроков <ArrowRight />
        </Link>
      </div>
    </div>
  );
}
