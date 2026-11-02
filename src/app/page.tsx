import Link from 'next/link';
import {
  Code2,
  CheckCircle2,
  Terminal,
  Grid3X3,
  BookOpen,
  ArrowRight,
  Zap,
  Award,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  const weeks = [
    { num: 1, title: 'Знакомство с программированием и C++', desc: '3 темы: Введение, Первая программа, Ввод данных и cin' },
    { num: 2, title: 'Переменные и типы данных', desc: '3 темы: Переменные, Типы данных, Арифметика и преобразования' },
    { num: 3, title: 'Условные конструкции', desc: '3 темы: if и else, Сложные условия && || !, switch и тернарный оператор' },
    { num: 4, title: 'Циклы', desc: '3 темы: Цикл for, Циклы while и do-while, break, continue и вложенные циклы' },
    { num: 5, title: 'Функции', desc: '3 темы: Знакомство с функциями, Параметры и return, Область видимости' },
    { num: 6, title: 'Массивы и строки', desc: '3 темы: Одномерные массивы, Обработка массивов, Строки std::string и матрицы' },
    { num: 7, title: 'Закрепление и алгоритмика', desc: '3 темы: Комбинирование конструкций, Алгоритмические задачи, Отладка' },
    { num: 8, title: 'Итоговый проект и контроль', desc: '3 темы: Проектирование программы, Разработка проекта, Итоговая работа' },
  ];

  return (
    <div style={{ minHeight: '100%', background: 'var(--bg)', color: 'var(--text)', transition: 'background-color 0.2s ease, color 0.2s ease' }}>
      {/* Hero Section Container */}
      <section style={{ padding: '36px 20px 20px' }}>
        <div style={{
          maxWidth: 980,
          margin: '0 auto',
          background: 'radial-gradient(circle at 50% 0%, rgba(0, 168, 232, 0.07) 0%, transparent 65%), var(--surface)',
          border: '1px solid var(--border)',
          borderRadius: 20,
          boxShadow: 'var(--shadow-md)',
          padding: '52px 32px 48px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 22,
        }}>
          {/* Ilmhona Logo */}
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: '3.2rem', fontWeight: 900, letterSpacing: '-0.04em' }}>
            <span style={{ color: 'var(--text)' }}>ilm</span>
            <span style={{ color: 'var(--primary)' }}>hona</span>
          </div>

          {/* Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '6px 16px',
            borderRadius: 9999,
            fontSize: 12.5,
            fontWeight: 700,
            background: 'var(--accent-dim)',
            color: 'var(--primary-accessible)',
            border: '1px solid rgba(0, 168, 232, 0.25)',
          }}>
            <Zap style={{ width: 14, height: 14 }} />
            2 месяца обучения · 8 недель · 24 темы · 384 интерактивных этапа
          </div>

          {/* Title */}
          <h1 style={{
            fontSize: 'clamp(2rem, 4vw, 3.1rem)',
            fontWeight: 900,
            lineHeight: 1.15,
            margin: 0,
            letterSpacing: '-0.02em',
            color: 'var(--text)',
          }}>
            Курс <span style={{ color: 'var(--primary-accessible)' }}>«C++ для начинающих»</span>
          </h1>

          <p style={{
            fontSize: '1.05rem',
            lineHeight: 1.65,
            color: 'var(--text-muted)',
            maxWidth: 680,
            margin: 0,
          }}>
            Интерактивная образовательная платформа центра <strong>Ilmhona</strong> в формате Stepik:
            понятная теория, встроенный редактор C++17 с автоматической проверкой тестов и личный кабинет с отслеживанием прогресса.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 4 }}>
            <Link
              href="/student/course"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 24px',
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 14,
                background: 'var(--primary)',
                color: '#ffffff',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(0, 168, 232, 0.28)',
                transition: 'transform 0.12s, box-shadow 0.12s',
              }}
            >
              <BookOpen style={{ width: 17, height: 17 }} />
              Перейти к 24 темам курса
            </Link>

            <Link
              href="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 22px',
                borderRadius: 10,
                fontWeight: 600,
                fontSize: 14,
                background: 'var(--surface-2)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                textDecoration: 'none',
                transition: 'all 0.12s',
              }}
            >
              Вход в платформу
              <ArrowRight style={{ width: 16, height: 16 }} />
            </Link>
          </div>

          {/* Quick Demo Login Box */}
          <div style={{
            marginTop: 10,
            padding: '12px 20px',
            borderRadius: 12,
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
              Быстрый вход для проверки возможностей:
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              <Link
                href="/login?demo=teacher"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: 'rgba(168, 85, 247, 0.12)',
                  color: '#7c3aed',
                  border: '1px solid rgba(168, 85, 247, 0.25)',
                }}
              >
                Вход как Преподаватель Ilmhona
              </Link>
              <Link
                href="/login?demo=student"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: 'none',
                  background: 'rgba(22, 163, 74, 0.12)',
                  color: 'var(--success)',
                  border: '1px solid rgba(22, 163, 74, 0.25)',
                }}
              >
                Вход как Студент курса
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pillars */}
      <section style={{ padding: '36px 20px', maxWidth: 1020, margin: '0 auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 20,
        }}>
          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 26,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'var(--accent-dim)',
              border: '1px solid rgba(0,168,232,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary-accessible)',
            }}>
              <Terminal style={{ width: 22, height: 22 }} />
            </div>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
              Редактор и песочница C++17
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
              Компиляция кода через локальный MinGW GCC 13.2 с автоматической подстановкой примеров и проверкой скрытых тестов в реальном времени.
            </p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 26,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(22, 163, 74, 0.12)',
              border: '1px solid rgba(22, 163, 74, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--success)',
            }}>
              <BookOpen style={{ width: 22, height: 22 }} />
            </div>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
              24 темы в структуре Stepik
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
              Каждый урок состоит из 16 последовательных шагов: лаконичная теория с аналогиями, практические задачи с автотестами и мини-квиз.
            </p>
          </div>

          <div style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 26,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            boxShadow: 'var(--shadow-sm)',
          }}>
            <div style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: 'rgba(168, 85, 247, 0.12)',
              border: '1px solid rgba(168, 85, 247, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#7c3aed',
            }}>
              <Grid3X3 style={{ width: 22, height: 22 }} />
            </div>
            <h3 style={{ fontSize: 16.5, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
              Сводная матрица успеваемости
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, margin: 0 }}>
              Панель преподавателя отображает статус всех 384 этапов для каждого студента, их отправленный код и точку остановки.
            </p>
          </div>
        </div>
      </section>

      {/* 8 Weeks Syllabus */}
      <section style={{
        padding: '48px 20px 64px',
        borderTop: '1px solid var(--border)',
        background: 'var(--surface)',
      }}>
        <div style={{ maxWidth: 1020, margin: '0 auto' }}>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 28,
          }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--primary-accessible)' }}>
                Программа курса
              </span>
              <h2 style={{ fontSize: 24, fontWeight: 800, margin: '4px 0 0', color: 'var(--text)' }}>
                8 недель интенсивной подготовки
              </h2>
            </div>
            <Link
              href="/student/course"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
                color: 'var(--primary-accessible)',
                textDecoration: 'none',
              }}
            >
              Перейти к темам уроков
              <ArrowRight style={{ width: 14, height: 14 }} />
            </Link>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: 16,
          }}>
            {weeks.map((w) => (
              <div
                key={w.num}
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  boxShadow: 'var(--shadow-sm)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 5,
                    background: 'var(--accent-dim)',
                    color: 'var(--primary-accessible)',
                    border: '1px solid rgba(0,168,232,0.25)',
                  }}>
                    Неделя {w.num}
                  </span>
                  <BookOpen style={{ width: 14, height: 14, color: 'var(--text-3)' }} />
                </div>
                <h4 style={{ fontSize: 13.5, fontWeight: 700, margin: 0, color: 'var(--text)' }}>
                  {w.title}
                </h4>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, margin: 0 }}>
                  {w.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
