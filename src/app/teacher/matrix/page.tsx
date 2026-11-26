'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { CPP_COURSE } from '@/lib/courses';
import HomeworkMatrix from '@/components/HomeworkMatrix';

export default function TeacherMatrixPage() {
  return <Suspense fallback={<div className="loading-screen"><div className="spinner" /></div>}><TeacherMatrix /></Suspense>;
}

function TeacherMatrix() {
  const query = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [slug, setSlug] = useState(() => query.get('course') || CPP_COURSE);

  const loadMatrix = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/teacher/matrix?course=${encodeURIComponent(slug)}`);
      const json = await res.json();
      setData(json);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatrix();
  }, [slug]);

  return (
    <div className="page page-wide">
      <div className="page-head">
        <div>
          <h1 className="h1">Матрица успеваемости</h1>
          <p>Прохождение уроков каждым студентом группы.</p>
        </div>
        <button onClick={loadMatrix} disabled={loading} className="btn btn-secondary btn-sm">
          <RefreshCw className={loading ? 'animate-spin' : ''} /> Обновить
        </button>
      </div>

      {data?.courses?.length > 0 && (
        <div style={{ display: 'inline-grid', gap: 6, marginBottom: 16 }}>
          <label htmlFor="matrix-course">Курс</label>
          <select id="matrix-course" className="input" value={slug} onChange={(event) => setSlug(event.target.value)}>
            {data.courses.map((course: { slug: string; title: string }) => (
              <option key={course.slug} value={course.slug}>{course.title}</option>
            ))}
          </select>
        </div>
      )}
      {loading ? (
        <div className="loading-screen" style={{ minHeight: '40vh' }}><div className="spinner" /></div>
      ) : data?.matrix ? (
        <HomeworkMatrix lessons={data.lessons || []} matrix={data.matrix || []} />
      ) : (
        <div className="card empty">Не удалось загрузить матрицу.</div>
      )}
    </div>
  );
}
