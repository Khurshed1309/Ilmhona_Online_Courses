'use client';

import { useRef } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import StudyDrawer from './StudyDrawer';
import s from './StepStepper.module.css';

export interface StepItem {
  id: string;
  stepType: string;
  title: string;
  isCompleted?: boolean;
}

function stepGroup(step: StepItem) {
  if (step.title.startsWith('ДЗ · ')) return 'Домашнее задание';
  if (step.id.includes('-self-study-applied-') || step.id.includes('-self-study-challenge-')) return 'Ещё задачи';
  if (step.stepType === 'CODE_PRACTICE' || step.stepType === 'QUIZ') return 'Практика';
  return 'Теория';
}

export default function StepStepper({ steps, currentStepIndex, onSelectStep }: {
  steps: StepItem[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const completed = steps.filter(step => step.isCompleted).length;
  const sections = steps.reduce<{ title: string; items: { step: StepItem; index: number }[] }[]>((result, step, index) => {
    const title = stepGroup(step);
    if (result.at(-1)?.title !== title) result.push({ title, items: [] });
    result.at(-1)?.items.push({ step, index });
    return result;
  }, []);

  return (
    <>
      <button type="button" className={s.trigger} aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
        <span>Шаг {currentStepIndex + 1} из {steps.length}</span>
        <progress aria-label="Прогресс урока" value={completed} max={Math.max(1, steps.length)} />
        <ChevronDown size={14} aria-hidden />
      </button>
      <StudyDrawer ref={drawer} title="Шаги урока">
        <p className={s.progress}>{completed} из {steps.length} пройдено</p>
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
                    {step.isCompleted && <Check size={16} aria-label="Пройден" />}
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
