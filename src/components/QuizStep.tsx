'use client';

import { useState } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import confetti from 'canvas-confetti';
import { plural } from '@/lib/format';
import s from './QuizStep.module.css';
import { correctQuizAnswer, type QuizAnswer, type QuizFeedback, type QuizQuestion } from '@/lib/quizzes';
import MarkdownView from './MarkdownView';

type PublicQuestion = Pick<QuizQuestion, 'question' | 'options' | 'multiple' | 'code'>;

interface QuizStepProps {
  quizDataJson: string;
  isCompleted?: boolean;
  onCheck: (answers: QuizAnswer[]) => Promise<QuizFeedback & { score: number }>;
  onNextStep?: () => void;
}

const LETTERS = 'АБВГДЕЖЗ';

export default function QuizStep({
  quizDataJson,
  isCompleted = false,
  onCheck,
  onNextStep,
}: QuizStepProps) {
  let questions: PublicQuestion[] = [];
  try {
    const data = JSON.parse(quizDataJson);
    questions = Array.isArray(data) ? data : [];
  } catch {
    questions = [];
  }

  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, QuizAnswer>>({});
  const [submitted, setSubmitted] = useState<boolean>(isCompleted);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<(QuizFeedback & { score: number }) | null>(null);

  if (!questions || questions.length === 0) {
    return <div className="empty">В этом шаге нет вопросов.</div>;
  }

  const handleSelect = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers(prev => {
      if (!questions[questionIndex].multiple) return { ...prev, [questionIndex]: optionIndex };
      const existing = prev[questionIndex];
      const indices = Array.isArray(existing) ? existing : [];
      const next = indices.includes(optionIndex) ? indices.filter(index => index !== optionIndex) : [...indices, optionIndex];
      if (next.length) return { ...prev, [questionIndex]: next };
      const answers = { ...prev };
      delete answers[questionIndex];
      return answers;
    });
  };

  const handleCheck = async () => {
    if (checking || submitted) return;
    setChecking(true);
    setError('');
    try {
      const feedback = await onCheck(questions.map((_, index) => selectedAnswers[index]));
      setResult(feedback);
      setSubmitted(true);
      if (feedback.correctCount === questions.length) {
        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось проверить ответы.');
    } finally {
      setChecking(false);
    }
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setResult(null);
    setError('');
    setSubmitted(false);
  };

  const answered = Object.keys(selectedAnswers).length;
  const allAnswered = answered === questions.length;
  const correctTotal = result?.correctCount ?? 0;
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
          const feedback = result?.feedback[qIdx];
          const correctIndexes = feedback?.correctIndexes ?? (feedback ? [feedback.correctIndex] : []);
          const isCorrect = feedback && selected !== undefined && correctQuizAnswer(selected, correctIndexes);

          return (
            <section key={qIdx} className={s.question}>
              <p className={s.questionText}>
                {questions.length > 1 && <span className={s.qNum}>{qIdx + 1}.</span>}
                {q.question}
              </p>

              {q.code && <MarkdownView content={`\`\`\`python
${q.code}
\`\`\``} />}
              {q.multiple && <p className="subtle">Отметьте все верные варианты.</p>}
              <div className={s.options}>
                {q.options.map((opt, optIdx) => {
                  let state = '';
                  const chosen = Array.isArray(selected) ? selected.includes(optIdx) : optIdx === selected;
                  if (submitted && feedback) {
                    if (correctIndexes.includes(optIdx)) state = s.right;
                    else if (chosen) state = s.wrong;
                    else state = s.dim;
                  } else if (chosen) {
                    state = s.selected;
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted || checking}
                      aria-pressed={chosen}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      className={`${s.option} ${state}`}
                    >
                      <span className={s.letter}>{LETTERS[optIdx] || optIdx + 1}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {submitted && feedback && (
                <div className={isCorrect ? s.explainOk : s.explainErr}>
                  <b>{isCorrect ? 'Верно.' : 'Неверно.'}</b> {feedback.explanation}
                </div>
              )}
            </section>
          );
        })
      )}

      {error && <p role="alert" className={s.explainErr}>{error}</p>}
      <div className={s.foot}>
        {submitted ? (
          <button onClick={handleReset} className="btn btn-ghost btn-sm">
            <RotateCcw /> Пройти заново
          </button>
        ) : (
          <span className="subtle">Отвечено {answered} из {questions.length}</span>
        )}

        {!submitted ? (
          <button onClick={handleCheck} disabled={!allAnswered || checking} className="btn btn-primary">
            {checking ? 'Проверяем…' : 'Проверить'}
          </button>
        ) : (
          <div className={s.footRight}>
            {!restoredFromProgress && (
              <span className={correctTotal === questions.length ? s.scoreOk : s.scoreWarn}>
                {correctTotal === questions.length
                  ? `Отлично! +${result?.score ?? 0} XP`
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
