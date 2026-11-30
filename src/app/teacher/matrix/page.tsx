'use client';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { DEFAULT_COURSE } from '@/lib/courses';
import HomeworkMatrix from '@/components/HomeworkMatrix';

export default function TeacherMatrixPage() {
  return <Suspense fallback={<PageSkeleton label="Загрузка матрицы" variant="table" />}><TeacherMatrix /></Suspense>;
}

function TeacherMatrix() {
  const query = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const slug = query.get('course') || DEFAULT_COURSE;
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState('');
  const refresh = () => setAttempt(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/teacher/matrix?course=${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.matrix) throw new Error(data.error || 'Не удалось загрузить матрицу.');
        if (!controller.signal.aborted) setData(data);
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [slug, attempt]);

  return (
    <div className="page page-wide">
      <div className="page-head">
        <div>
          <h1 className="h1">Матрица успеваемости</h1>
          <p>Прохождение уроков каждым студентом группы.</p>
        </div>
        <button onClick={refresh} disabled={loading} className="btn btn-secondary btn-sm">
          <RefreshCw className={loading ? 'animate-spin' : ''} /> Обновить
        </button>
      </div>

      {data?.courses?.length > 0 && (
        <div style={{ display: 'inline-grid', gap: 6, marginBottom: 16 }}>
          <label htmlFor="matrix-course">Курс</label>
          <select id="matrix-course" className="input" value={slug} onChange={(event) => router.replace(`/teacher/matrix?course=${encodeURIComponent(event.target.value)}`, { scroll: false })}>
            {data.courses.map((course: { slug: string; title: string }) => (
              <option key={course.slug} value={course.slug}>{course.title}</option>
            ))}
          </select>
        </div>
      )}
      {loading ? (
        <PageSkeleton label="Загрузка матрицы" variant="table" />
      ) : error ? <LoadError message={error} onRetry={refresh} /> : data?.matrix ? (
        <HomeworkMatrix lessons={data.lessons || []} matrix={data.matrix || []} />
      ) : (
        <LoadError message="Не удалось загрузить матрицу." onRetry={refresh} />
      )}
    </div>
  );
}
