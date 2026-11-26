'use client';

import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, HelpCircle, Terminal, Trophy } from 'lucide-react';
import s from './StepStepper.module.css';

export interface StepItem {
  id: string;
  orderIndex: number;
  stepType: 'THEORY' | 'CODE_PRACTICE' | 'QUIZ' | string;
  title: string;
  isCompleted?: boolean;
  score?: number;
  maxScore?: number;
}

interface StepStepperProps {
  steps: StepItem[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export function stepTypeLabel(type: string, title: string) {
  if (title?.startsWith('ДЗ · ')) return 'Домашнее задание';
  if (type === 'CODE_PRACTICE') return 'Задача';
  if (type === 'QUIZ') return 'Тест';
  if (type === 'SUMMARY' || title?.includes('Итоги')) return 'Итоги';
  if (title?.includes('Пример')) return 'Пример';
  return 'Теория';
}

function isFinalStep(step: StepItem) {
  return step.stepType === 'SUMMARY' || step.title?.includes('Итоги');
}

// Иконка по типу шага; у пройденных шагов её заменяет галочка
export function StepTypeIcon({ step, size = 15 }: { step: StepItem; size?: number }) {
  if (step.stepType === 'CODE_PRACTICE') return <Terminal size={size} />;
  if (step.stepType === 'QUIZ') return <HelpCircle size={size} />;
  if (isFinalStep(step)) return <Trophy size={size} />;
  return <BookOpen size={size} />;
}

export default function StepStepper({ steps, currentStepIndex, onSelectStep }: StepStepperProps) {
  // Подсказка рисуется вне прокручиваемой полосы (position: fixed), иначе её обрежет overflow
  const [tip, setTip] = useState<{ idx: number; x: number; y: number } | null>(null);
  const current = steps[currentStepIndex];
  const trackRef = useRef<HTMLOListElement>(null);

  // Текущий шаг всегда в поле зрения, даже если полоса шагов прокручивается (узкие экраны)
  useEffect(() => {
    const el = trackRef.current?.children[currentStepIndex] as HTMLElement | undefined;
    const track = trackRef.current;
    if (el && track) {
      track.scrollLeft = el.offsetLeft - track.offsetLeft - (track.clientWidth - el.offsetWidth) / 2;
    }
  }, [currentStepIndex]);

  const showTip = (idx: number, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setTip({ idx, x: r.left + r.width / 2, y: r.bottom + 10 });
  };

  return (
    <div className={s.wrap}>
      <label className={s.quickJump}>
        <span>Шаг {currentStepIndex + 1} из {steps.length}</span>
        <select value={currentStepIndex} onChange={(event) => onSelectStep(Number(event.target.value))}>
          {steps.map((step, index) => (
            <option key={step.id} value={index}>{index + 1}. {step.title}{step.isCompleted ? ' ✓' : ''}</option>
          ))}
        </select>
      </label>
      <ol ref={trackRef} className={`${s.track} scrollbar-none`} aria-label="Шаги урока">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const label = `Шаг ${idx + 1} · ${stepTypeLabel(step.stepType, step.title)}: ${step.title}${step.isCompleted ? ' (пройден)' : ''}`;
          return (
            <li key={step.id || idx} className={s.item}>
              <button
                type="button"
                className={`${s.dot} ${step.isCompleted ? s.done : ''} ${isCurrent ? s.current : ''}`}
                onClick={() => onSelectStep(idx)}
                onMouseEnter={(e) => showTip(idx, e.currentTarget)}
                onMouseLeave={() => setTip(null)}
                onFocus={(e) => showTip(idx, e.currentTarget)}
                onBlur={() => setTip(null)}
                aria-label={label}
                aria-current={isCurrent ? 'step' : undefined}
              >
                {step.isCompleted && !isCurrent ? <Check size={16} strokeWidth={3} /> : <StepTypeIcon step={step} />}
              </button>
            </li>
          );
        })}
      </ol>

      {current && (
        <p className={s.caption}>
          Шаг {currentStepIndex + 1} из {steps.length} · {stepTypeLabel(current.stepType, current.title)}
        </p>
      )}

      {tip && steps[tip.idx] && (
        <div className={s.tip} style={{ left: tip.x, top: tip.y }} role="tooltip">
          <small>Шаг {tip.idx + 1} · {stepTypeLabel(steps[tip.idx].stepType, steps[tip.idx].title)}</small>
          {steps[tip.idx].title}
        </div>
      )}
    </div>
  );
}
