'use client';

import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { CPP_COURSE } from '@/lib/courses';
import HomeworkMatrix from '@/components/HomeworkMatrix';

export default function TeacherMatrixPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [slug, setSlug] = useState(CPP_COURSE);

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
        <label style={{ display: 'inline-grid', gap: 6, marginBottom: 16 }}>
          Курс
          <select className="input" value={slug} onChange={(event) => setSlug(event.target.value)}>
            {data.courses.map((course: { slug: string; title: string }) => (
              <option key={course.slug} value={course.slug}>{course.title}</option>
            ))}
          </select>
        </label>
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
