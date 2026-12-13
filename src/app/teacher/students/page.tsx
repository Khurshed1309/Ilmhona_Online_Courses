'use client';

import StudyMetrics from '@/components/StudyMetrics';
import { studyPercent, type StudyCounts } from '@/lib/study-metrics';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useState, useEffect, useRef } from 'react';
import { Download, KeyRound, Lock, LockOpen, Search, UserPlus, X } from 'lucide-react';
import ModalDialog from '@/components/ModalDialog';
import StudentDetailModal from '@/components/StudentDetailModal';
import { initials } from '@/lib/format';
import s from './students.module.css';

type Student = {
  id: string; name: string; login: string; isBlocked: boolean;
  study: StudyCounts; completedLessons: number; totalLessons: number;
  progressPercent: number; acceptedSubmissions: number; totalSubmissions: number;
};

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [group, setGroup] = useState<{ id: string; name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const adding = useRef(false);
  const [accountFilter, setAccountFilter] = useState('all');
  const [order, setOrder] = useState('name');
  const [search, setSearch] = useState('');
  const [accountBusy, setAccountBusy] = useState<string | null>(null);
  const [reset, setReset] = useState<{ name: string; password: string } | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);

  // Добавление студента
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLogin, setNewLogin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const fetchStudents = async () => {
    setLoading(true);
    setListError('');
    try {
      const res = await fetch('/api/teacher/students');
      const data = await res.json();
      if (!res.ok || !data.students) throw new Error(data.error || 'Не удалось загрузить список студентов.');
      setStudents(data.students);
      setGroup(data.group);
    } catch {
      setListError('Не удалось загрузить список студентов.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adding.current) return;
    adding.current = true;
    setIsAdding(true);
    setAddError(null);

    try {
      const res = await fetch('/api/teacher/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, login: newLogin, password: newPassword }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setAddError(data.error || 'Не удалось добавить студента');
        setIsAdding(false);
        return;
      }

      setNewName('');
      setNewLogin('');
      setNewPassword('');
      setIsAddOpen(false);
      fetchStudents();
    } catch (err: any) {
      setAddError(err.message);
    } finally {
      adding.current = false;
      setIsAdding(false);
    }
  };

  const updateAccount = async (student: Student, action: 'block' | 'unblock' | 'reset-password') => {
    if (accountBusy) return;
    const question = action === 'block' ? 'Заблокировать аккаунт' : action === 'unblock' ? 'Разблокировать аккаунт' : 'Сбросить пароль';
    if (!confirm(question + ' ученика ' + student.name + '? Учебный прогресс сохранится.')) return;
    setAccountBusy(student.id);
    setAddError(null);
    try {
      const res = await fetch('/api/teacher/students/' + encodeURIComponent(student.id), { method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось обновить аккаунт');
      if (data.temporaryPassword) setReset({ name: student.name, password: data.temporaryPassword });
      await fetchStudents();
    } catch (error) { setAddError(error instanceof Error ? error.message : 'Не удалось обновить аккаунт'); }
    finally { setAccountBusy(null); }
  };

  const term = search.trim().toLocaleLowerCase('ru');
  const filtered = students.filter(student => {
    const matchesAccount = accountFilter === 'all' || (accountFilter === 'blocked') === student.isBlocked;
    return matchesAccount && (student.name.toLocaleLowerCase('ru').includes(term) || student.login.toLowerCase().includes(term));
  }).sort((left, right) =>
    (order === 'progress' ? right.progressPercent - left.progressPercent : 0) || left.name.localeCompare(right.name, 'ru'));


  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="h1">Студенты</h1>
          <p>{students.length} учеников · самостоятельная регистрация</p>
        </div>
        <div className={s.actions}>
          {!loading && !listError && students.length > 0 && <a href="/api/teacher/students?format=csv" className="btn btn-secondary">
            <Download aria-hidden /> Скачать отчёт CSV
          </a>}
          <button onClick={() => { setAddError(null); setIsAddOpen(true); }} disabled={!group} className="btn btn-primary">
            <UserPlus /> Добавить студента
          </button>
        </div>
      </div>

      {addError && !isAddOpen && <p className="alert alert-danger" role="alert">{addError}</p>}
      <div className={s.filters}>
        <div className={`input-icon ${s.search}`}>
          <Search />
          <input className="input" type="text" placeholder="Поиск по имени или логину" aria-label="Поиск по имени или логину" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <label><span>Аккаунты</span><select className="input" value={accountFilter} onChange={event => setAccountFilter(event.target.value)}>
          <option value="all">Все</option><option value="active">Активные</option><option value="blocked">Заблокированные</option>
        </select></label>
        <label><span>Сортировка</span><select className="input" value={order} onChange={event => setOrder(event.target.value)}>
          <option value="name">По имени</option><option value="progress">По прогрессу</option>
        </select></label>
      </div>

      <div className={`card table-wrap ${s.roster}`} role="region" aria-label="Список студентов" tabIndex={0}>
        {loading ? (
          <PageSkeleton label="Загрузка списка студентов" variant="table" />
        ) : listError ? <LoadError message={listError} onRetry={() => void fetchStudents()} /> : (
          <table className={`table ${s.table}`} role="table">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">Студент</th>
                <th role="columnheader" scope="col">Прогресс по всем курсам</th>
                <th role="columnheader" scope="col" className={s.alignEnd}>Уроков</th>
                <th role="columnheader" scope="col" className={s.alignEnd}>Принято решений</th>
                <th role="columnheader" scope="col"><span className="sr-only">Действия</span></th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {filtered.length > 0 ? (
                filtered.map((st) => (
                  <tr key={st.id} role="row">
                    <td role="cell">
                      <button className={s.student} onClick={() => setProfileId(st.id)}>
                        <span className="avatar" aria-hidden="true">{initials(st.name)}</span>
                        <span>
                          <b>{st.name}</b>
                          <small>{st.login}{st.isBlocked ? ' · Заблокирован' : ''}</small>
                        </span>
                      </button>
                    </td>
                    <td role="cell" className={s.progressCell}>
                      <span className={s.fieldLabel} aria-hidden="true">Прогресс по всем курсам</span>
                      <div className={s.progress}>
                        <span className="progress progress-thin progress-success"><span style={{ width: `${st.study ? studyPercent(st.study.completedAll, st.study.allSteps) : st.progressPercent}%` }} /></span>
                        <span className="num">{st.progressPercent}%</span>
                      </div>
                      <StudyMetrics study={st.study} />
                    </td>
                    <td role="cell" className={s.alignEnd}>
                      <span className={s.fieldLabel} aria-hidden="true">Уроков</span>
                      <span className="num">{st.completedLessons} / {st.totalLessons ?? 0}</span>
                    </td>
                    <td role="cell" className={s.alignEnd}>
                      <span className={s.fieldLabel} aria-hidden="true">Принято решений</span>
                      <span className="num">{st.acceptedSubmissions}</span>
                      <small className="subtle"> из {st.totalSubmissions}</small>
                    </td>
                    <td role="cell" className={s.accountActions}>
                      <button onClick={() => setProfileId(st.id)} className="btn btn-ghost btn-sm">Профиль</button>
                      <button type="button" disabled={accountBusy !== null} onClick={() => updateAccount(st, 'reset-password')} className="icon-btn" aria-label="Сбросить пароль" title="Сбросить пароль"><KeyRound /></button>
                      <button type="button" disabled={accountBusy !== null} onClick={() => updateAccount(st, st.isBlocked ? 'unblock' : 'block')} className={st.isBlocked ? 'icon-btn' : 'icon-btn icon-btn-danger'}
                        aria-label={st.isBlocked ? 'Разблокировать аккаунт' : 'Заблокировать аккаунт'} title={st.isBlocked ? 'Разблокировать аккаунт' : 'Заблокировать аккаунт'}>
                        {st.isBlocked ? <LockOpen /> : <Lock />}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr role="row"><td role="cell" colSpan={5} className={`empty ${s.empty}`}>Студенты не найдены.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {profileId && <StudentDetailModal studentId={profileId} onClose={() => setProfileId(null)} />}

      {reset && <ModalDialog label="Новый пароль ученика" maxWidth={440} onClose={() => setReset(null)}>
        <div className="modal-head"><h3 className="h2">Пароль обновлён</h3><button className="icon-btn" data-close-dialog aria-label="Закрыть"><X /></button></div>
        <div className="modal-body stack gap-16">
          <p>Передайте новый пароль ученику {reset.name} лично. Старый пароль и прежние сеансы больше не действуют.</p>
          <input className="input num" aria-label="Временный пароль" readOnly value={reset.password} onFocus={event => event.currentTarget.select()} />
          <small className="muted">Ученик сможет изменить пароль в настройках аккаунта. После закрытия окна пароль больше не показывается.</small>
          <button type="button" data-close-dialog className="btn btn-primary">Закрыть</button>
        </div>
      </ModalDialog>}
      {isAddOpen && (
        <ModalDialog label="Новый студент" maxWidth={440} onClose={() => setIsAddOpen(false)}>
            <div className="modal-head">
              <h3 className="h2">Новый студент</h3>
              <button className="icon-btn" data-close-dialog title="Закрыть"><X /></button>
            </div>
            <form onSubmit={handleAddStudent} className="modal-body stack gap-16">
              {addError && <div className="alert alert-danger">{addError}</div>}

              <div className="field">
                <label htmlFor="new-name">Имя и фамилия</label>
                <input id="new-name" className="input" type="text" required placeholder="Фаридун Рахимов"
                  value={newName} onChange={(e) => setNewName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="new-login">Логин</label>
                <input id="new-login" className="input" type="text" autoComplete="off" autoCapitalize="none" required minLength={3} maxLength={32} placeholder="python_student"
                  value={newLogin} onChange={(e) => setNewLogin(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="new-pass">Пароль</label>
                <input id="new-pass" className="input num" type="password" required minLength={8} maxLength={72} autoComplete="new-password"
                  value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                <small className="subtle">Укажите уникальный пароль, не короче 8 символов.</small>
              </div>

              <div className="row gap-8" style={{ justifyContent: 'flex-end', paddingTop: 4 }}>
                <button type="button" data-close-dialog className="btn btn-ghost">Отмена</button>
                <button type="submit" disabled={isAdding} className="btn btn-primary">
                  {isAdding ? 'Добавляем…' : 'Добавить'}
                </button>
              </div>
            </form>
        </ModalDialog>
      )}
    </div>
  );
}
