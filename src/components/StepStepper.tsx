'use client';

import { stepikLabels } from '@/lib/stepik';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Check, CircleDashed, HelpCircle, List, ListChecks, Terminal, Trophy, Video } from 'lucide-react';
import StudyDrawer from './StudyDrawer';
import s from './StepStepper.module.css';

export interface StepItem {
  id: string;
  stepType: string;
  title: string;
  isCompleted?: boolean;
  progressEligible?: boolean;
  stepik?: Pick<import('@/lib/stepik').StepikData, 'grading' | 'kind'> | null;
}

function stepGroup(step: StepItem) {
  if (step.title.startsWith('ДЗ · ')) return 'Домашнее задание';
  if (step.id.includes('-self-study-applied-') || step.id.includes('-self-study-challenge-')) return 'Ещё задачи';
  if (step.stepType === 'CODE_PRACTICE' || step.stepType === 'QUIZ' || step.stepType.startsWith('STEPIK_')) return 'Практика';
  return 'Теория';
}

function stepType(step: StepItem) {
  if (step.title.startsWith('ДЗ · ')) return 'Домашнее задание';
  if (step.stepType === 'QUIZ') return 'Тест';
  if (step.stepType === 'CODE_PRACTICE') return 'Задача';
  if (step.stepType === 'SUMMARY') return 'Итоги';
  if (stepikLabels[step.stepType]) return stepikLabels[step.stepType];
  return 'Теория';
}

export function noGrader(step: StepItem) {
  return step.progressEligible === false ||
    (step.stepik?.grading === 'unavailable' && !['text', 'video'].includes(step.stepik.kind));
}
function StepIcon({ step }: { step: StepItem }) {
  if (step.isCompleted) return <Check className={s.check} size={17} strokeWidth={2.8} aria-hidden />;
  if (noGrader(step)) return <CircleDashed size={17} aria-hidden />;
  const Icon = step.stepType === 'QUIZ' || step.stepType === 'STEPIK_CHOICE' ? HelpCircle
    : step.stepType === 'CODE_PRACTICE' ? Terminal
    : step.stepType === 'VIDEO' ? Video
    : step.stepType.startsWith('STEPIK_') ? ListChecks
    : step.stepType === 'SUMMARY' ? Trophy : BookOpen;
  return <Icon size={17} aria-hidden />;
}

export default function StepStepper({ steps, currentStepIndex, onSelectStep }: {
  steps: StepItem[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const ready = useRef(false);
  const [tip, setTip] = useState<{ index: number; x: number; y: number } | null>(null);
  const current = steps[currentStepIndex];

  useEffect(() => {
    const list = track.current;
    const item = list?.children[currentStepIndex];
    if (!list || !item) return;
    const reveal = (smooth: boolean) => {
      const current = item.getBoundingClientRect();
      const visible = list.getBoundingClientRect();
      if (current.left < visible.left + 4 || current.right > visible.right - 4) {
        list.scrollTo({ left: list.scrollLeft + current.left - visible.left - (visible.width - current.width) / 2,
          behavior: smooth ? 'smooth' : 'instant' });
      }
    };
    reveal(ready.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    ready.current = true;
    const resize = new ResizeObserver(() => reveal(false));
    resize.observe(list);
    return () => resize.disconnect();
  }, [currentStepIndex]);

  useEffect(() => {
    const hide = () => setTip(null);
    window.addEventListener('resize', hide);
    window.addEventListener('scroll', hide, true);
    return () => {
      window.removeEventListener('resize', hide);
      window.removeEventListener('scroll', hide, true);
    };
  }, []);

  function showTip(index: number, element: HTMLElement) {
    const { left, width, bottom } = element.getBoundingClientRect();
    const half = Math.min(144, (window.innerWidth - 24) / 2);
    const x = Math.max(half + 12, Math.min(window.innerWidth - half - 12, left + width / 2));
    setTip({ index, x, y: bottom + 8 });
  }
  const eligible = steps.filter(step => !noGrader(step));
  const completed = eligible.filter(step => step.isCompleted).length;
  const unavailable = steps.length - eligible.length;
  const sections = steps.reduce<{ title: string; items: { step: StepItem; index: number }[] }[]>((result, step, index) => {
    const title = stepGroup(step);
    if (result.at(-1)?.title !== title) result.push({ title, items: [] });
    result.at(-1)?.items.push({ step, index });
    return result;
  }, []);

  return (
    <>
      <nav className={s.rail} aria-label="Навигация по уроку" onKeyDown={event => {
        if (event.key === 'Escape') setTip(null);
      }}>
        <ol ref={track} className={s.track} aria-label="Шаги урока">
          {steps.map((step, index) => (
            <li key={step.id}><button type="button" className={s.step} data-done={step.isCompleted || undefined} data-unavailable={noGrader(step) || undefined}
              aria-current={index === currentStepIndex ? 'step' : undefined}
              aria-label={`Шаг ${index + 1} · ${stepType(step)}: ${step.title}${step.isCompleted ? ' (пройден)' : noGrader(step) ? ' (проверка недоступна)' : ''}`}
              onFocus={event => { if (event.currentTarget.matches(':focus-visible')) showTip(index, event.currentTarget); }}
              onBlur={() => setTip(null)}
              onMouseEnter={event => { if (window.matchMedia('(hover: hover)').matches) showTip(index, event.currentTarget); }}
              onMouseLeave={() => setTip(null)}
              onClick={() => { setTip(null); onSelectStep(index); }}>
              <StepIcon step={step} />
            </button></li>
          ))}
        </ol>
        <div className={s.meta}>
          {current && <p>Шаг {currentStepIndex + 1} из {steps.length} <span>· {stepType(current)}</span></p>}
          {eligible.length > 0 && <div role="progressbar" aria-label="Прогресс по доступным шагам"
            aria-valuemin={0} aria-valuemax={eligible.length} aria-valuenow={completed} className={s.meter}>
            <span style={{ width: completed / eligible.length * 100 + '%' }} />
          </div>}
          <button type="button" className={s.trigger} aria-label="Все шаги урока" title="Все шаги урока"
            aria-haspopup="dialog" onClick={() => { setTip(null); drawer.current?.showModal(); }}><List size={17} aria-hidden /></button>
        </div>
      </nav>
      {tip && steps[tip.index] && createPortal(
        <div className={s.tip} style={{ left: tip.x, top: tip.y }} role="tooltip">
          <small>Шаг {tip.index + 1} · {stepType(steps[tip.index])}</small>
          {steps[tip.index].title}
        </div>, document.body)}
      <StudyDrawer ref={drawer} title="Шаги урока">
        <p className={s.progress}>{eligible.length ? `${completed} из ${eligible.length} доступных шагов пройдено` : 'Нет доступных для зачёта шагов'}{unavailable > 0 && ` · ${unavailable} без проверки`}</p>
        <div className={s.legend} aria-label="Статусы шагов">
          <span><Check size={14} aria-hidden /> Пройден</span>
          <span><CircleDashed size={14} aria-hidden /> Проверка недоступна</span>
        </div>
        {sections.map(({ title, items }, groupIndex) => (
          <section key={title + groupIndex} className={s.group}>
            <h3>{title}</h3>
            <ol start={items[0].index + 1}>
              {items.map(({ step, index }) => (
                <li key={step.id}>
                  <button type="button" aria-current={index === currentStepIndex ? 'step' : undefined}
                    onClick={() => {
                      drawer.current?.close();
                      onSelectStep(index);
                    }}>
                    <span className={s.index}>{index + 1}</span>
                    <span>{step.title.replace(/^ДЗ · /, '').replace(/^\p{Extended_Pictographic}️?\s*/u, '')}</span>
                    {step.isCompleted ? <Check size={16} aria-label="Пройден" /> : noGrader(step) && <CircleDashed className={s.unavailable} size={16} aria-label="Проверка недоступна" />}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </StudyDrawer>
    </>
  );
}
