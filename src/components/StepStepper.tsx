'use client';

import React from 'react';
import { Check, Code2, HelpCircle, Trophy, BookOpen } from 'lucide-react';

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
  lessonTitle?: string;
}

function StepIcon({ stepType, title }: { stepType: string; title: string }) {
  if (stepType === 'CODE_PRACTICE') return <Code2 className="w-3.5 h-3.5" />;
  if (stepType === 'QUIZ') return <HelpCircle className="w-3.5 h-3.5" />;
  if (title?.includes('Итоги') || title?.includes('Финал')) return <Trophy className="w-3.5 h-3.5" />;
  return <BookOpen className="w-3.5 h-3.5" />;
}

function stepTypeLabel(type: string, title: string) {
  if (type === 'CODE_PRACTICE') return 'Практика C++';
  if (type === 'QUIZ') return 'Тест';
  if (title?.includes('Итоги')) return 'Итоги темы';
  if (title?.includes('Пример')) return 'Пример';
  return 'Теория';
}

export default function StepStepper({ steps, currentStepIndex, onSelectStep, lessonTitle }: StepStepperProps) {
  const completedCount = steps.filter(s => s.isCompleted).length;
  const earnedScore = steps.reduce((acc, s) => acc + (s.isCompleted ? (s.score || s.maxScore || 10) : 0), 0);
  const totalScore = steps.reduce((acc, s) => acc + (s.maxScore || 10), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {/* Step pills row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', overflowX: 'auto', padding: '4px 2px' }} className="scrollbar-none">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const isDone = !!step.isCompleted;

          let bg = 'var(--surface-raised)';
          let color = 'var(--text-2)';
          let border = '1px solid var(--border)';
          let shadow = 'none';

          if (isDone && isCurrent) {
            bg = '#16a34a'; color = '#fff'; border = '1px solid #15803d';
            shadow = '0 0 0 2px #fff, 0 0 0 4px #16a34a';
          } else if (isDone) {
            bg = '#16a34a'; color = '#fff'; border = '1px solid #15803d';
          } else if (isCurrent) {
            bg = 'var(--accent)'; color = '#fff'; border = '1px solid var(--accent)';
            shadow = '0 0 0 2px var(--surface-2), 0 0 0 4px var(--accent)';
          }

          const tooltip = `Шаг ${idx + 1} · ${stepTypeLabel(step.stepType, step.title)}: ${step.title.replace(/^[📖💡💻❓🏁]\s*\d*[:.]?\s*/, '')}`;

          return (
            <div key={step.id || idx} style={{ position: 'relative', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                title={tooltip}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 7,
                  background: bg,
                  color,
                  border,
                  boxShadow: shadow,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  flexShrink: 0,
                }}
              >
                {isDone ? (
                  <Check style={{ width: 15, height: 15, strokeWidth: 3 }} />
                ) : (
                  <StepIcon stepType={step.stepType} title={step.title} />
                )}
              </button>
              {/* Triangle pointer under current */}
              {isCurrent && (
                <div className="step-pointer" />
              )}
            </div>
          );
        })}
      </div>

      {/* Subtitle bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 2px 0',
        borderTop: '1px solid var(--border-subtle)',
        fontSize: '11.5px',
        color: 'var(--text-2)',
      }}>
        <span style={{ fontWeight: 600, color: 'var(--text-1)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '55%' }}>
          {lessonTitle}
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <span>{completedCount} из {steps.length} шагов</span>
          <span style={{ color: 'var(--success)', fontWeight: 700 }}>{earnedScore} / {totalScore} баллов</span>
        </span>
      </div>
    </div>
  );
}
