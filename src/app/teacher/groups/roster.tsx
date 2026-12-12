'use client';

import { useMemo, useState } from 'react';
import { Search, UsersRound } from 'lucide-react';
import { manageGroup } from './actions';
import styles from './groups.module.css';

export type RosterStudent = { id: string; name: string; groupId: string | null };
export type RosterGroup = { id: string; name: string; archived: boolean };

export default function Roster({ students, groups }: { students: RosterStudent[]; groups: RosterGroup[] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [picked, setPicked] = useState<string[]>([]);
  const available = groups.filter(group => !group.archived);
  const groupNames = useMemo(() => new Map(groups.map(group => [group.id, group.name])), [groups]);
  const search = query.trim().toLocaleLowerCase('ru-RU');
  const visible = students.filter(student =>
    (filter === 'all' || (student.groupId ?? 'unassigned') === filter) &&
    student.name.toLocaleLowerCase('ru-RU').includes(search));
  const selected = visible.filter(student => picked.includes(student.id));

  return (
    <section className={styles.panel} aria-labelledby="roster-title">
      <header className={styles.sectionHead}>
        <h2 id="roster-title"><UsersRound size={20} aria-hidden="true" /> Все ученики</h2>
        <span className={styles.count}>{visible.length} из {students.length}</span>
      </header>
      <div className={styles.filters}>
        <label>Поиск по имени
          <span className={styles.search}><Search size={17} aria-hidden="true" />
            <input className="input" type="search" value={query} onChange={event => { setQuery(event.target.value); setPicked([]); }} placeholder="Имя ученика" />
          </span>
        </label>
        <label>Текущая группа
          <select className="input" value={filter} onChange={event => { setFilter(event.target.value); setPicked([]); }}>
            <option value="all">Все группы</option>
            <option value="unassigned">Без группы</option>
            {groups.map(group => <option key={group.id} value={group.id}>{group.name}{group.archived ? ' · архив' : ''}</option>)}
          </select>
        </label>
      </div>
      {selected.length > 0 && <form action={manageGroup} className={styles.bulk}>
        <input type="hidden" name="action" value="move" />
        {selected.map(student => <input type="hidden" name="student" key={student.id} value={student.id} />)}
        <span>Выбрано: {selected.length}</span>
        <label className="sr-only" htmlFor="bulk-group">Группа для выбранных учеников</label>
        <select className="input" name="group" id="bulk-group" required defaultValue="">
          <option value="">Выбрать группу</option>
          {available.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
        </select>
        <button className="btn btn-primary" disabled={!available.length}>Назначить выбранным</button>
      </form>}
      {visible.length ? <ul className={styles.roster}>
        {visible.map(student => <li className={styles.row} key={student.id}>
          <label className={styles.student}>
            <input type="checkbox" checked={picked.includes(student.id)} onChange={event => {
              const checked = event.target.checked;
              setPicked(previous => checked ? [...previous, student.id] : previous.filter(id => id !== student.id));
            }} />
            <span><strong>{student.name}</strong><small>{(student.groupId && groupNames.get(student.groupId)) || 'Без группы'}</small></span>
          </label>
          <form action={manageGroup} className={styles.assign} aria-label={`Назначить группу для ${student.name}`}>
            <input type="hidden" name="action" value="move" />
            <input type="hidden" name="student" value={student.id} />
            <select className="input" name="group" aria-label="Новая группа" required defaultValue="">
              <option value="">Выбрать группу</option>
              {available.filter(group => group.id !== student.groupId).map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
            </select>
            <button className="btn btn-secondary" disabled={!available.some(group => group.id !== student.groupId)}>Назначить</button>
          </form>
        </li>)}
      </ul> : <p className={styles.empty}>{students.length ? 'Ученики по этому фильтру не найдены.' : 'Ученики появятся здесь после регистрации.'}</p>}
    </section>
  );
}
