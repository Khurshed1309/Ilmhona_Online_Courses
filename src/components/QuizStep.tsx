'use client';

import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { plural } from '@/lib/format';
import s from './QuizStep.module.css';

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

const LETTERS = 'АБВГДЕЖЗ';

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

  if (!questions || questions.length === 0) {
    return <div className="empty">В этом шаге нет вопросов.</div>;
  }

  const handleSelect = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const handleCheck = () => {
    const correctCount = questions.filter((q, idx) => selectedAnswers[idx] === q.correctIndex).length;
    const calculatedScore = Math.round((correctCount / questions.length) * 10);
    setSubmitted(true);

    if (correctCount === questions.length) {
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      onComplete(calculatedScore);
    } else if (correctCount > 0) {
      onComplete(calculatedScore);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  const answered = Object.keys(selectedAnswers).length;
  const allAnswered = answered === questions.length;
  const correctTotal = questions.filter((q, idx) => selectedAnswers[idx] === q.correctIndex).length;
  // Шаг был пройден раньше: ответов в памяти нет, показываем только итог
  const restoredFromProgress = submitted && answered === 0;

  return (
    <div className={s.quiz}>
      <span className={s.kind}>Тест</span>
      <h2 className={s.title}>Проверьте себя</h2>
      <p className={s.sub}>
        {questions.length === 1
          ? 'Один вопрос по материалу урока.'
          : `${questions.length} ${plural(questions.length, 'вопрос', 'вопроса', 'вопросов')} по материалу урока.`}
      </p>

      {restoredFromProgress ? (
        <div className={s.resultOk}>Тест уже пройден. Можно пройти его заново или идти дальше.</div>
      ) : (
        questions.map((q, qIdx) => {
          const selected = selectedAnswers[qIdx];
          const isCorrect = selected === q.correctIndex;

          return (
            <section key={qIdx} className={s.question}>
              <p className={s.questionText}>
                {questions.length > 1 && <span className={s.qNum}>{qIdx + 1}.</span>}
                {q.question}
              </p>

              <div className={s.options}>
                {q.options.map((opt, optIdx) => {
                  let state = '';
                  if (submitted) {
                    if (optIdx === q.correctIndex) state = s.right;
                    else if (optIdx === selected) state = s.wrong;
                    else state = s.dim;
                  } else if (optIdx === selected) {
                    state = s.selected;
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      className={`${s.option} ${state}`}
                    >
                      <span className={s.letter}>{LETTERS[optIdx] || optIdx + 1}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {submitted && (
                <div className={isCorrect ? s.explainOk : s.explainErr}>
                  <b>{isCorrect ? 'Верно.' : 'Неверно.'}</b> {q.explanation}
                </div>
              )}
            </section>
          );
        })
      )}

      <div className={s.foot}>
        {submitted ? (
          <button onClick={handleReset} className="btn btn-ghost btn-sm">
            <RotateCcw /> Пройти заново
          </button>
        ) : (
          <span className="subtle">Отвечено {answered} из {questions.length}</span>
        )}

        {!submitted ? (
          <button onClick={handleCheck} disabled={!allAnswered} className="btn btn-primary">
            Проверить
          </button>
        ) : (
          <div className={s.footRight}>
            {!restoredFromProgress && (
              <span className={correctTotal === questions.length ? s.scoreOk : s.scoreWarn}>
                {correctTotal === questions.length
                  ? `Отлично! +${Math.round((correctTotal / questions.length) * 10)} XP`
                  : `Почти! ${correctTotal} из ${questions.length} верно`}
              </span>
            )}
            {onNextStep && (
              <button onClick={onNextStep} className="btn btn-primary">
                Дальше <ArrowRight />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
