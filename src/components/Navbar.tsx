'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LogOut, ArrowRightLeft, Sun, Moon } from 'lucide-react';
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
  { href: '/student/dashboard', label: 'Мои курсы' },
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
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (response.ok) setUser((await response.json()).user ?? null);
      })
      .catch(() => {});
    return () => controller.abort();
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
