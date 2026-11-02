'use client';

import { useState } from 'react';
import { CheckCircle2, XCircle, HelpCircle, ArrowRight, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface QuizStepProps {
  quizDataJson: string;
  isCompleted?: boolean;
  onComplete: (score: number) => void;
  onNextStep?: () => void;
}

export default function QuizStep({
  quizDataJson,
  isCompleted = false,
  onComplete,
  onNextStep,
}: QuizStepProps) {
  let questions: QuizQuestion[] = [];
  try {
    questions = JSON.parse(quizDataJson);
  } catch {
    questions = [];
  }

  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState<boolean>(isCompleted);
  const [score, setScore] = useState<number>(isCompleted ? 10 : 0);

  if (!questions || questions.length === 0) {
    return (
      <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
        В этом шаге нет вопросов для проверки.
      </div>
    );
  }

  const handleSelect = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionIndex]: optionIndex,
    }));
  };

  const handleCheck = () => {
    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) {
        correctCount++;
      }
    });

    const calculatedScore = Math.round((correctCount / questions.length) * 10);
    setScore(calculatedScore);
    setSubmitted(true);

    if (correctCount === questions.length) {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
      });
      onComplete(calculatedScore);
    } else if (correctCount > 0) {
      onComplete(calculatedScore);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  const allAnswered = Object.keys(selectedAnswers).length === questions.length;
  const isPerfect = submitted && questions.every((q, idx) => selectedAnswers[idx] === q.correctIndex);

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: 16 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: 'var(--text-1)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <HelpCircle style={{ width: 22, height: 22, color: '#f59e0b' }} />
          Контрольный тест: Проверка понимания
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-2)', margin: '4px 0 0' }}>
          Выберите правильный ответ для каждого вопроса, чтобы закрепить пройденную тему.
        </p>
      </div>

      {/* Questions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {questions.map((q, qIdx) => {
          const userSelected = selectedAnswers[qIdx];
          const isCorrect = userSelected === q.correctIndex;

          return (
            <div
              key={qIdx}
              style={{
                background: 'var(--surface-1)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <span style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'var(--surface-raised)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-1)',
                  fontSize: 12,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  marginTop: 1,
                }}>
                  {qIdx + 1}
                </span>
                <p style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-1)', lineHeight: 1.4 }}>
                  {q.question}
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 34 }}>
                {q.options.map((opt, optIdx) => {
                  const isOptionSelected = userSelected === optIdx;

                  let optBg = 'var(--surface-2)';
                  let optBorder = 'var(--border)';
                  let optColor = 'var(--text-1)';

                  if (submitted) {
                    if (optIdx === q.correctIndex) {
                      optBg = 'rgba(34, 197, 94, 0.12)';
                      optBorder = 'rgba(34, 197, 94, 0.4)';
                      optColor = 'var(--success)';
                    } else if (isOptionSelected && !isCorrect) {
                      optBg = 'rgba(239, 68, 68, 0.12)';
                      optBorder = 'rgba(239, 68, 68, 0.4)';
                      optColor = 'var(--danger)';
                    } else {
                      optBg = 'var(--surface-raised)';
                      optBorder = 'var(--border)';
                      optColor = 'var(--text-3)';
                    }
                  } else if (isOptionSelected) {
                    optBg = 'var(--accent-dim)';
                    optBorder = 'var(--accent)';
                    optColor = 'var(--accent)';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '11px 16px',
                        borderRadius: 8,
                        border: `1px solid ${optBorder}`,
                        background: optBg,
                        color: optColor,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: submitted ? 'default' : 'pointer',
                        transition: 'all 0.12s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{opt}</span>
                      {submitted && optIdx === q.correctIndex && (
                        <CheckCircle2 style={{ width: 16, height: 16, color: 'var(--success)', flexShrink: 0 }} />
                      )}
                      {submitted && isOptionSelected && !isCorrect && (
                        <XCircle style={{ width: 16, height: 16, color: 'var(--danger)', flexShrink: 0 }} />
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div style={{
                  marginLeft: 34,
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: 12,
                  background: isCorrect ? 'rgba(34, 197, 94, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                  border: isCorrect ? '1px solid rgba(34, 197, 94, 0.25)' : '1px solid rgba(245, 158, 11, 0.25)',
                  color: isCorrect ? 'var(--success)' : '#f59e0b',
                }}>
                  <p style={{ fontWeight: 700, margin: '0 0 2px' }}>
                    {isCorrect ? '✓ Верно!' : '✗ Неверно.'}
                  </p>
                  <p style={{ margin: 0, color: 'var(--text-2)' }}>{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action Footer */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 16,
        borderTop: '1px solid var(--border)',
      }}>
        <div>
          {submitted ? (
            <button
              onClick={handleReset}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                fontSize: 12.5,
                fontWeight: 600,
                background: 'var(--surface-raised)',
                border: '1px solid var(--border)',
                color: 'var(--text-2)',
                cursor: 'pointer',
              }}
            >
              <RotateCcw style={{ width: 14, height: 14 }} />
              Пройти заново
            </button>
          ) : (
            <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>
              Отвечено: {Object.keys(selectedAnswers).length} из {questions.length}
            </span>
          )}
        </div>

        <div>
          {!submitted ? (
            <button
              onClick={handleCheck}
              disabled={!allAnswered}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '9px 20px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                border: 'none',
                background: allAnswered ? 'var(--accent)' : 'var(--surface-raised)',
                color: allAnswered ? '#ffffff' : 'var(--text-3)',
                cursor: allAnswered ? 'pointer' : 'not-allowed',
                boxShadow: allAnswered ? '0 2px 10px rgba(0,168,232,0.25)' : 'none',
              }}
            >
              Проверить ответы
            </button>
          ) : (
            onNextStep && (
              <button
                onClick={onNextStep}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '9px 20px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 700,
                  border: 'none',
                  background: 'var(--success)',
                  color: '#ffffff',
                  cursor: 'pointer',
                  boxShadow: '0 2px 10px rgba(34,197,94,0.3)',
                }}
              >
                Следующий шаг
                <ArrowRight style={{ width: 15, height: 15 }} />
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}
