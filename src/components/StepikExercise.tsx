'use client';

import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, GripVertical, RotateCcw } from 'lucide-react';
import type { StepikInteraction } from '@/lib/stepik';
import s from './StepikMaterial.module.css';

type Answer = string | number[] | number[][] | string[];

function initial(task: StepikInteraction): Answer {
  switch (task.kind) {
    case 'matching': return task.prompts.map(() => -1);
    case 'fill-blanks': return task.options.map(() => '');
    case 'sorting': return task.options.map((_, index) => index);
    case 'choice': return [];
    case 'table': return task.rows.map(() => []);
    default: return '';
  }
}

export default function StepikExercise({ task, onCheck, checkedLocally = false, adapted = false, survey = false }: {
  task: StepikInteraction;
  onCheck?: (answer: Answer) => Promise<boolean>;
  checkedLocally?: boolean;
  adapted?: boolean;
  survey?: boolean;
}) {
  const [answer, setAnswer] = useState(() => initial(task));
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState('');
  const [tone, setTone] = useState<'success' | 'error' | 'note'>('note');
  const [dragged, setDragged] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  function clearDrag() {
    setDragged(null);
    setDropTarget(null);
  }
  function destination(x: number, y: number) {
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-sort-position]');
    return row?.dataset.sortPosition === undefined ? null : Number(row.dataset.sortPosition);
  }
  function toggle(indices: number[], index: number, multiple: boolean) {
    if (!multiple) return [index];
    return indices.includes(index) ? indices.filter(item => item !== index) : [...indices, index];
  }
  function swap(position: number, next: number) {
    const items = [...answer as number[]];
    const [item] = items.splice(position, 1);
    items.splice(next, 0, item);
    setAnswer(items);
    setTone('note');
    setResult('');
  }
  let fields: ReactNode;
  switch (task.kind) {
    case 'choice': {
      const selected = answer as number[];
      fields = task.options.map((label, index) => <label key={index} className={s.option}>
        <input name="choice" type={task.multiple ? 'checkbox' : 'radio'} checked={selected.includes(index)}
          onChange={() => setAnswer(toggle(selected, index, task.multiple))} /><span>{label}</span>
      </label>);
      break;
    }
    case 'matching':
      fields = task.prompts.map((label, index) => <label key={index} className={s.pair}><span>{label}</span>
        <select className="input" value={(answer as number[])[index]} required
          onChange={event => setAnswer((answer as number[]).map((item, i) => i === index ? Number(event.target.value) : item))}>
          <option value="-1" disabled>Выберите соответствие</option>
          {task.options.map((option, i) => <option value={i} key={i}>{option}</option>)}
        </select>
      </label>);
      break;
    case 'fill-blanks':
      fields = <p className={s.blanks}>{task.segments.map((segment, index) => <span key={index}>{segment}
        {index < task.options.length && (
          task.options[index].length ? <select aria-label={'Пропуск ' + (index + 1)} className="input input-sm" required
            value={(answer as string[])[index]}
            onChange={event => setAnswer((answer as string[]).map((item, i) => i === index ? event.target.value : item))}>
            <option value="" disabled>Выберите</option>
            {task.options[index].map((value, i) => <option key={i}>{value}</option>)}
          </select>
            : <input aria-label={'Пропуск ' + (index + 1)} className="input input-sm" required
                value={(answer as string[])[index]}
                onChange={event => setAnswer((answer as string[]).map((item, i) => i === index ? event.target.value : item))} />
        )}
      </span>)}</p>;
      break;
    case 'sorting':
      fields = <ol className={s.sorting}>{(answer as number[]).map((item, index, all) => <li key={item}
        data-sort-position={index} data-dragging={dragged === index || undefined} data-target={dropTarget === index && dragged !== index || undefined}
        onDragOver={event => { if (dragged !== null) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setDropTarget(index); } }}
        onDrop={event => {
          if (dragged === null) return;
          event.preventDefault();
          if (dragged !== index) swap(dragged, index);
          clearDrag();
        }}>
        <span className={s.grip} draggable={!pending} title="Перетащить"
          onDragStart={event => { setDragged(index); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(index)); }}
          onDragEnd={clearDrag}
          onPointerDown={event => {
            if (event.pointerType !== 'touch' || pending) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragged(index);
          }}
          onPointerMove={event => {
            if (event.pointerType === 'touch' && dragged !== null) setDropTarget(destination(event.clientX, event.clientY));
          }}
          onPointerUp={event => {
            if (event.pointerType !== 'touch' || dragged === null) return;
            const position = destination(event.clientX, event.clientY);
            if (position !== null && position !== dragged) swap(dragged, position);
            clearDrag();
          }}
          onPointerCancel={clearDrag}><GripVertical size={20} aria-hidden /></span>
        <span>{task.options[item]}</span>
        <button type="button" className="btn btn-secondary btn-sm" disabled={index === 0}
          aria-label={task.options[item] + ' выше'} onClick={() => swap(index, index - 1)}><ArrowUp size={16} aria-hidden /></button>
        <button type="button" className="btn btn-secondary btn-sm" disabled={index === all.length - 1}
          aria-label={task.options[item] + ' ниже'} onClick={() => swap(index, index + 1)}><ArrowDown size={16} aria-hidden /></button>
      </li>)}</ol>;
      break;
    case 'table':
      fields = <div className={s.tableScroll}><table><thead><tr><td />{task.columns.map((label, index) =>
        <th scope="col" key={index}>{label}</th>)}</tr></thead><tbody>{task.rows.map((label, row) =>
        <tr key={row}><th scope="row">{label}</th>{task.columns.map((column, index) => <td key={index}>
          <input aria-label={label + ' · ' + column} name={'row-' + row} type={task.multiple ? 'checkbox' : 'radio'}
            checked={(answer as number[][])[row].includes(index)}
            onChange={() => setAnswer((answer as number[][]).map((items, r) => r === row ? toggle(items, index, task.multiple) : items))} />
        </td>)}</tr>)}</tbody></table></div>;
      break;
    default: {
      const update = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setAnswer(event.target.value);
      fields = <label className={s.shortAnswer}>Ответ
        {task.kind === 'number'
          ? <input className="input" required inputMode="decimal" value={answer as string} onChange={update} />
          : <textarea className="input" rows={3} spellCheck={false} autoCapitalize="off"
              value={answer as string} onChange={update} />}
      </label>;
    }
  }
  return <form className={s.exercise} data-feedback={tone} onChange={() => {
    if (tone !== 'note') { setTone('note'); setResult(''); }
  }} onSubmit={async event => {
    event.preventDefault();
    if (pending || !onCheck) return;
    setTone('note');
    if (task.kind === 'matching' && (answer as number[]).includes(-1)) { setResult('Установите все соответствия.'); return; }
    if (task.kind === 'choice' && !(answer as number[]).length) { setResult('Выберите ответ.'); return; }
    if (task.kind === 'table' && !task.multiple && (answer as number[][]).some(row => row.length === 0)) { setResult('Ответьте в каждой строке.'); return; }
    setPending(true);
    try {
      const accepted = await onCheck(answer);
      setTone(accepted ? 'success' : 'error');
      setResult(accepted ? survey ? 'Ответ сохранён. Опрос без баллов.' : 'Ответ принят.' : 'Ответ пока не принят. Попробуйте ещё раз.');
    } catch (error) {
      setTone('error');
      setResult(error instanceof Error ? error.message : 'Проверка недоступна.');
    }
    finally { setPending(false); }
  }}>
    <fieldset disabled={pending}><legend>{survey ? 'Опрос без баллов' : 'Ваш ответ'}</legend>{fields}</fieldset>
    {onCheck && <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>{pending ? 'Сохраняем…' : survey ? 'Сохранить ответ' : 'Проверить'}</button>}
    {(adapted || checkedLocally) && <small className={s.checkSource}>
      {adapted ? 'Адаптация Ilmhona' : 'Проверочные данные Ilmhona'}
    </small>}
    <div role="status">{result && <p key={result} data-tone={tone} className="motion-enter">{tone === 'success' ? <CheckCircle2 size={19} aria-hidden /> : tone === 'error' ? <RotateCcw size={18} aria-hidden /> : null}{result}</p>}</div>
  </form>;
}
