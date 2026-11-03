'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut, ArrowRightLeft, Sun, Moon, Flame, Zap } from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { initials } from '@/lib/format';
import s from './Navbar.module.css';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  group?: { id: string; name: string; code: string } | null;
}

const studentLinks = [
  { href: '/student/dashboard', label: 'Мой путь' },
  { href: '/student/course', label: 'Уроки' },
  { href: '/student/progress', label: 'Успеваемость' },
];

const teacherLinks = [
  { href: '/teacher/dashboard', label: 'Группа' },
  { href: '/teacher/matrix', label: 'Матрица' },
  { href: '/teacher/students', label: 'Студенты' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [game, setGame] = useState<{ streak: number; xp: number; level: number; xpPerLevel: number } | null>(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (!d.user) return;
        setUser(d.user);
        // Серия, XP и уровень показываем в шапке только студенту
        if (d.user.role === 'STUDENT') {
          fetch('/api/student/progress')
            .then(r => r.json())
            .then(p => setGame({ streak: p.streak ?? 0, xp: p.xp ?? 0, level: p.level ?? 1, xpPerLevel: p.xpPerLevel ?? 200 }))
            .catch(() => {});
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/login');
    router.refresh();
  };

  if (pathname.startsWith('/student/lesson/') || pathname.startsWith('/design')) return null;

  const isTeacher = user?.role === 'TEACHER';
  const links = !user ? [] : isTeacher ? teacherLinks : studentLinks;

  const themeButton = (
    <button onClick={toggleTheme} className="icon-btn" title={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}>
      {theme === 'dark' ? <Sun /> : <Moon />}
    </button>
  );

  return (
    <header className={s.header}>
      <div className={s.inner}>
        <Link href={user ? (isTeacher ? '/teacher/dashboard' : '/student/dashboard') : '/'} className={s.logo}>
          ilm<span>hona</span>
        </Link>
        <span className={s.course}>C++ для начинающих</span>

        {links.length > 0 && (
          <nav className={s.nav}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={pathname.startsWith(l.href) ? s.linkActive : s.link}>
                {l.label}
              </Link>
            ))}
          </nav>
        )}

        <div className={s.right}>
          {user ? (
            <>
              {game && (
                <div className={s.game}>
                  <span className="chip chip-streak" title="Дней подряд"><Flame /> {game.streak}</span>
                  <span className="chip chip-xp" title="Опыт"><Zap /> {game.xp}</span>
                  <span className={s.level} title={`Уровень ${game.level}`}>
                    <b>{game.level}</b>
                    <span className={s.levelBar}>
                      <span style={{ width: `${((game.xp % game.xpPerLevel) / game.xpPerLevel) * 100}%` }} />
                    </span>
                  </span>
                </div>
              )}
              {themeButton}
              <div className={s.user}>
                <span className="avatar">{initials(user.name)}</span>
                <span className={s.userText}>
                  <b>{user.name}</b>
                  <small className={isTeacher ? s.roleTeacher : s.roleStudent}>{isTeacher ? 'Преподаватель' : 'Студент'}</small>
                </span>
              </div>
              <Link href="/login" className="icon-btn" title="Сменить аккаунт"><ArrowRightLeft /></Link>
              <button onClick={handleLogout} className="icon-btn" title="Выйти"><LogOut /></button>
            </>
          ) : (
            <>
              {themeButton}
              <Link href="/login" className="btn btn-ghost btn-sm">Войти</Link>
              <Link href="/register" className="btn btn-primary btn-sm">Регистрация</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
