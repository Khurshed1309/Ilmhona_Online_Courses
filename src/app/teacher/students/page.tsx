'use client';

import StudyMetrics from '@/components/StudyMetrics';
import { studyPercent, type StudyCounts } from '@/lib/study-metrics';

import PageSkeleton from '@/components/PageSkeleton';
import LoadError from '@/components/LoadError';
import { useState, useEffect, useRef } from 'react';
import { Check, Copy, Search, Trash2, UserPlus, X } from 'lucide-react';
import ModalDialog from '@/components/ModalDialog';
import StudentDetailModal from '@/components/StudentDetailModal';
import { initials } from '@/lib/format';
import s from './students.module.css';

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<any[]>([]);
  const [group, setGroup] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const adding = useRef(false);
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);

  // Добавление студента
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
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

  const handleCopyInvite = async () => {
    if (!group?.code) return;
    try {
      await navigator.clipboard.writeText(group.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setListError('Не удалось скопировать код. Выделите его и скопируйте вручную.');
    }
  };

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
        body: JSON.stringify({ name: newName, email: newEmail, password: newPassword }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setAddError(data.error || 'Не удалось добавить студента');
        setIsAdding(false);
        return;
      }

      setNewName('');
      setNewEmail('');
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

  const handleRemoveStudent = async (studentId: string, studentName: string) => {
    setAddError(null);
    if (!confirm(`Исключить студента ${studentName} из группы?`)) return;

    try {
      const res = await fetch(`/api/teacher/students?id=${encodeURIComponent(studentId)}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setAddError(data.error || 'Не удалось исключить студента');
        return;
      }
      fetchStudents();
      if (profileId === studentId) setProfileId(null);
    } catch {
      setAddError('Не удалось исключить студента. Повторите попытку.');
    }
  };

  const filtered = students.filter(
    (st) => st.name.toLowerCase().includes(search.toLowerCase()) || st.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="h1">Студенты</h1>
          <p>{group?.name || 'Группа'} · {students.length} в группе</p>
        </div>
        <button onClick={() => { setAddError(null); setIsAddOpen(true); }} disabled={!group} className="btn btn-primary">
          <UserPlus /> Добавить студента
        </button>
      </div>

      {addError && !isAddOpen && <p className="alert alert-danger" role="alert">{addError}</p>}
      {group?.code && <div className={`card ${s.invite}`}>
        <div>
          <b>Код группы</b>
          <span className="muted">Студенты вводят его при регистрации и попадают в группу автоматически.</span>
        </div>
        <div className="row gap-8">
          <span className={s.code}>{group.code}</span>
          <button onClick={handleCopyInvite} className="btn btn-secondary btn-sm">
            {copied ? <Check /> : <Copy />} {copied ? 'Скопировано' : 'Копировать'}
          </button>
        </div>
      </div>}

      <div className={`input-icon ${s.search}`}>
        <Search />
        <input className="input" type="text" placeholder="Поиск по имени или почте" aria-label="Поиск по имени или почте" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="card table-wrap" role="region" aria-label="Список студентов" tabIndex={0}>
        {loading ? (
          <PageSkeleton label="Загрузка списка студентов" variant="table" />
        ) : listError ? <LoadError message={listError} onRetry={() => void fetchStudents()} /> : (
          <table className="table">
            <thead>
              <tr>
                <th>Студент</th>
                <th>Прогресс по всем курсам</th>
                <th style={{ textAlign: 'right' }}>Уроков</th>
                <th style={{ textAlign: 'right' }}>Принято решений</th>
                <th scope="col"><span className="sr-only">Действия</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map((st) => (
                  <tr key={st.id}>
                    <td>
                      <button className={s.student} onClick={() => setProfileId(st.id)}>
                        <span className="avatar" aria-hidden="true">{initials(st.name)}</span>
                        <span>
                          <b>{st.name}</b>
                          <small>{st.email}</small>
                        </span>
                      </button>
                    </td>
                    <td style={{ minWidth: 200 }}>
                      <div className={s.progress}>
                        <span className="progress progress-thin progress-success"><span style={{ width: `${st.study ? studyPercent(st.study.completedAll, st.study.allSteps) : st.progressPercent}%` }} /></span>
                        <span className="num">{st.progressPercent}%</span>
                      </div>
                      <StudyMetrics study={st.study} />
                    </td>
                    <td className="num" style={{ textAlign: 'right' }}>{st.completedLessons} / {st.totalLessons ?? 0}</td>
                    <td style={{ textAlign: 'right' }}>
                      <span className="num">{st.acceptedSubmissions}</span>
                      <small className="subtle"> из {st.totalSubmissions}</small>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button onClick={() => setProfileId(st.id)} className="btn btn-ghost btn-sm">Профиль</button>
                      <button
                        onClick={() => handleRemoveStudent(st.id, st.name)}
                        className="icon-btn icon-btn-danger"
                        title="Исключить из группы"
                      >
                        <Trash2 />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="empty">Студенты не найдены.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {profileId && <StudentDetailModal studentId={profileId} onClose={() => setProfileId(null)} />}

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
                <label htmlFor="new-email">Электронная почта</label>
                <input id="new-email" className="input" type="email" required placeholder="student@ilmhona.org"
                  value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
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
