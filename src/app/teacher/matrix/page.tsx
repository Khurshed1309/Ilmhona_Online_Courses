'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Grid3X3, ArrowLeft, RefreshCw, BarChart2 } from 'lucide-react';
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
    <div style={{ minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', padding: '32px 20px 60px' }}>
      <div style={{ maxWidth: 1360, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* Title & Actions */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          borderBottom: '1px solid var(--border)',
          paddingBottom: 20,
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link
                href="/teacher/dashboard"
                style={{ fontSize: 12, color: 'var(--text-muted)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
              >
                <ArrowLeft style={{ width: 14, height: 14 }} />
                Назад в кабинет
              </Link>
              <span style={{ color: 'var(--border)' }}>/</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)' }}>
                Сводная матрица успеваемости
              </span>
            </div>

            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Grid3X3 style={{ width: 24, height: 24, color: 'var(--success)' }} />
              Сводная матрица прохождения 24 тем
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
              Детализация прогресса по 384 интерактивным этапам группы Ilmhona. Нажмите на ячейку любого урока, чтобы увидеть этапы и код студента.
            </p>
          </div>

          <button
            onClick={loadMatrix}
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: 12.5,
              fontWeight: 600,
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <RefreshCw style={{ width: 14, height: 14 }} className={loading ? 'animate-spin' : ''} />
            <span>Обновить таблицу</span>
          </button>
        </div>

        {/* Matrix Table */}
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '40vh' }}>
            <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--success)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : data?.matrix ? (
          <HomeworkMatrix
            lessons={data.lessons || []}
            matrix={data.matrix || []}
          />
        ) : (
          <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
            Не удалось загрузить данные матрицы.
          </div>
        )}
      </div>
    </div>
  );
}
