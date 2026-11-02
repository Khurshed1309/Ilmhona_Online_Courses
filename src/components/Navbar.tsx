'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BookOpen, LayoutDashboard, BarChart3, Users, Grid3X3,
  LogOut, ArrowRightLeft, Sun, Moon,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  group?: { id: string; name: string; code: string } | null;
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => { if (d.user) setUser(d.user); })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
    router.refresh();
  };

  const isStudent = user?.role === 'STUDENT';
  const isTeacher = user?.role === 'TEACHER';

  if (pathname.startsWith('/student/lesson/')) return null;

  const navLink = (active: boolean): React.CSSProperties => ({
    display: 'flex', alignItems: 'center', gap: 5,
    padding: '6px 12px', borderRadius: 8, fontSize: 13, fontWeight: 600,
    textDecoration: 'none', transition: 'all 0.12s',
    background: active ? 'var(--accent-dim)' : 'transparent',
    color: active ? 'var(--primary-accessible)' : 'var(--text-muted)',
    border: active ? '1px solid rgba(0,168,232,0.25)' : '1px solid transparent',
  });

  const iconBtn: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: '6px 8px', borderRadius: 8,
    border: '1px solid var(--border)', background: 'var(--surface)',
    cursor: 'pointer', color: 'var(--text-muted)', transition: 'all 0.12s',
    boxShadow: 'var(--shadow-sm)',
  };

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      height: 56,
      background: 'var(--surface)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      boxShadow: 'var(--shadow-sm)',
      transition: 'background-color 0.2s ease, border-color 0.2s ease',
    }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 20px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Left: Logo + nav */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'baseline', textDecoration: 'none' }}>
            <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: -0.5, color: 'var(--text)' }}>ilm</span>
            <span style={{ fontSize: 21, fontWeight: 900, letterSpacing: -0.5, color: 'var(--primary)' }}>hona</span>
          </Link>

          <div style={{ width: 1, height: 16, background: 'var(--border)' }} />
          <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600, whiteSpace: 'nowrap' }}>
            C++ для начинающих
          </span>

          {user && (
            <nav style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 8 }}>
              {isStudent && (
                <>
                  <Link href="/student/dashboard" style={navLink(pathname.startsWith('/student/dashboard'))}>
                    <LayoutDashboard style={{ width: 14, height: 14 }} /> Кабинет
                  </Link>
                  <Link href="/student/course" style={navLink(pathname.startsWith('/student/course'))}>
                    <BookOpen style={{ width: 14, height: 14 }} /> Уроки
                  </Link>
                  <Link href="/student/progress" style={navLink(pathname.startsWith('/student/progress'))}>
                    <BarChart3 style={{ width: 14, height: 14 }} /> Прогресс
                  </Link>
                </>
              )}
              {isTeacher && (
                <>
                  <Link href="/teacher/dashboard" style={navLink(pathname === '/teacher/dashboard')}>
                    <LayoutDashboard style={{ width: 14, height: 14 }} /> Главная
                  </Link>
                  <Link href="/teacher/matrix" style={navLink(pathname.startsWith('/teacher/matrix'))}>
                    <Grid3X3 style={{ width: 14, height: 14 }} /> Матрица
                  </Link>
                  <Link href="/teacher/students" style={navLink(pathname.startsWith('/teacher/students'))}>
                    <Users style={{ width: 14, height: 14 }} /> Студенты
                  </Link>
                </>
              )}
            </nav>
          )}
        </div>

        {/* Right: user info + actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {user ? (
            <>
              <div style={{ textAlign: 'right', marginRight: 4 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)' }}>{user.name}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
                  <span style={{
                    fontSize: 10.5, fontWeight: 700, padding: '1px 7px', borderRadius: 6,
                    background: isTeacher ? 'rgba(167,139,250,0.14)' : 'rgba(22,163,74,0.12)',
                    color: isTeacher ? (theme === 'light' ? '#7c3aed' : '#a78bfa') : 'var(--success)',
                    border: isTeacher ? '1px solid rgba(167,139,250,0.28)' : '1px solid rgba(22,163,74,0.28)',
                  }}>
                    {isTeacher ? 'Преподаватель' : 'Студент'}
                  </span>
                  {user.group && (
                    <span style={{ fontSize: 10.5, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>{user.group.code}</span>
                  )}
                </div>
              </div>

              <button onClick={toggleTheme} style={iconBtn} title={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}>
                {theme === 'dark' ? <Sun style={{ width: 15, height: 15, color: '#f59e0b' }} /> : <Moon style={{ width: 15, height: 15, color: 'var(--text-muted)' }} />}
              </button>
              <Link href="/login" style={iconBtn} title="Сменить аккаунт">
                <ArrowRightLeft style={{ width: 14, height: 14 }} />
              </Link>
              <button onClick={handleLogout} style={{ ...iconBtn, color: 'var(--danger)' }} title="Выйти">
                <LogOut style={{ width: 14, height: 14 }} />
              </button>
            </>
          ) : (
            <>
              <button onClick={toggleTheme} style={iconBtn} title={theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}>
                {theme === 'dark' ? <Sun style={{ width: 15, height: 15, color: '#f59e0b' }} /> : <Moon style={{ width: 15, height: 15, color: 'var(--text-muted)' }} />}
              </button>
              <Link href="/login" style={{ ...navLink(false), color: 'var(--text)' }}>Вход</Link>
              <Link href="/register" style={{
                display: 'flex', alignItems: 'center', padding: '7px 15px',
                borderRadius: 8, fontSize: 12.5, fontWeight: 700,
                background: 'var(--primary)', color: '#ffffff', textDecoration: 'none',
                boxShadow: '0 2px 8px rgba(0,168,232,0.3)', transition: 'all 0.12s',
              }}>
                Регистрация
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
