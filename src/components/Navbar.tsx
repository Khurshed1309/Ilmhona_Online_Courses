'use client';

import IlmhonaLogo from './IlmhonaLogo';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Sun, Moon } from 'lucide-react';
import { useDismissibleDetails } from './useDismissibleDetails';
import { useTheme } from '@/components/ThemeProvider';
import { teacherActions } from '@/lib/teacher-actions';
import s from './Navbar.module.css';

interface User {
  id: string;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
}
const studentLinks = [
  { href: '/student/dashboard', label: 'Мои курсы' },
  { href: '/student/course', label: 'Уроки' },
  { href: '/student/progress', label: 'Успеваемость' },
  { href: '/student/rating', label: 'Рейтинг' },
];
const teacherLinks = [
  { href: '/teacher/dashboard', label: 'Обзор' },
  { href: '/teacher/matrix', label: 'Матрица' },
  { href: '/teacher/students', label: 'Студенты' },
  { href: '/teacher/groups', label: 'Группы' },
  { href: '/teacher/studio', label: 'Курсы' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [logoutError, setLogoutError] = useState(false);
  const menu = useDismissibleDetails();
  const actionMenu = useDismissibleDetails();
  const loggingOut = useRef(false);
  const { theme, toggleTheme } = useTheme();
  const embedded = pathname.startsWith('/student/lesson/') || pathname.startsWith('/design');

  useEffect(() => {
    if (menu.current) menu.current.open = false;
    if (actionMenu.current) actionMenu.current.open = false;
    if (embedded) return;
    const controller = new AbortController();
    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (response.ok && !controller.signal.aborted) setUser((await response.json()).user ?? null);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [embedded, pathname]);

  async function logout() {
    if (loggingOut.current) return;
    loggingOut.current = true;
    setLogoutError(false);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error();
      setUser(null);
      router.push('/login');
      router.refresh();
    } catch {
      setLogoutError(true);
    } finally {
      loggingOut.current = false;
    }
  }

  if (embedded) return null;

  const teacher = user?.role === 'TEACHER';
  const links = teacher ? teacherLinks : studentLinks;
  const themeLabel = theme === 'dark' ? 'Светлая тема' : 'Тёмная тема';
  const ThemeIcon = theme === 'dark' ? Sun : Moon;
  const navigation = links.map(({ href, label }) => (
    <Link key={href} href={href} prefetch={false} aria-current={pathname.startsWith(href) ? 'page' : undefined}
      onClick={() => { if (menu.current) menu.current.open = false; }}>{label}</Link>
  ));

  const actionLinks = teacherActions.map(({ href, label }) => (
    <Link key={href} href={href} prefetch={false} aria-current={pathname === href ? 'page' : undefined}
      onClick={() => {
        if (menu.current) menu.current.open = false;
        if (actionMenu.current) actionMenu.current.open = false;
      }}>{label}</Link>
  ));

  return (
    <header className={`${s.header} site-nav`} data-dashboard={pathname === '/student/dashboard' || undefined}>
      <a className="skip-link" href="#main-content">К содержимому</a>
      <div className={s.inner}>
        <Link href={user ? links[0].href : '/'} prefetch={false} className={s.logo}><IlmhonaLogo /></Link>
        {user && <nav className={s.nav} aria-label="Основная навигация">{navigation}</nav>}
        <div className={s.actions}>
          {teacher && (
            <details ref={actionMenu} className={`${s.account} ${s.teacherActions} ${s.solidMenu} motion-popover`}>
              <summary>Действия <ChevronDown data-chevron size={15} aria-hidden /></summary>
              <nav className={s.accountPanel} aria-label="Действия преподавателя">{actionLinks}</nav>
            </details>
          )}
          {user ? (
            <details ref={menu} className={`${s.account} ${s.solidMenu} motion-popover`}>
              <summary aria-label={`Меню аккаунта ${user.name}`}>
                <span>{user.name}</span><ChevronDown data-chevron className={s.chevron} size={15} aria-hidden />
                <Menu className={s.mobileIcon} size={20} aria-hidden />
              </summary>
              <div className={s.accountPanel}>
                <div className={s.identity}><strong>{user.name}</strong><small>{teacher ? 'Преподаватель' : 'Студент'}</small></div>
                <nav className={s.mobileNav} aria-label="Основная навигация">{navigation}{teacher && actionLinks}</nav>
                <button type="button" onClick={toggleTheme}><ThemeIcon size={16} aria-hidden /> {themeLabel}</button>
                <Link href="/account" prefetch={false}>Настройки аккаунта</Link>
                <Link href="/login" prefetch={false}>Сменить аккаунт</Link>
                <button type="button" onClick={logout}>Выйти</button>
                {logoutError && <small role="alert">Не удалось выйти. Повторите попытку.</small>}
              </div>
            </details>
          ) : (
            <>
              <button type="button" onClick={toggleTheme} className="icon-btn" aria-label={themeLabel} title={themeLabel}><ThemeIcon /></button>
              <Link href="/login" prefetch={false} className="btn btn-ghost btn-sm">Войти</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
