'use client';

import { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import HomeworkMatrix from '@/components/HomeworkMatrix';

export default function TeacherMatrixPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadMatrix = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/teacher/matrix');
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
  }, []);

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
