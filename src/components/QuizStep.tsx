'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import s from './QuizStep.module.css';
import { correctQuizAnswer, type QuizAnswer, type QuizFeedback, type QuizQuestion } from '@/lib/quizzes';
import MarkdownView from './MarkdownView';

type PublicQuestion = Pick<QuizQuestion, 'question' | 'options' | 'multiple' | 'code'>;

interface QuizStepProps {
  quizDataJson: string;
  isCompleted?: boolean;
  onCheck: (answers: QuizAnswer[]) => Promise<QuizFeedback & { score: number }>;
}

const LETTERS = 'АБВГДЕЖЗ';

export default function QuizStep({
  quizDataJson,
  isCompleted = false,
  onCheck,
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
      {questions.length > 1 && <h1 className={s.title}>Проверка знаний</h1>}

      {restoredFromProgress ? (
        <div><h1 className={s.title}>{questions.length === 1 ? questions[0].question : 'Тест пройден'}</h1><p className={s.resultOk}>Ответ сохранён.</p></div>
      ) : (
        questions.map((q, qIdx) => {
          const selected = selectedAnswers[qIdx];
          const feedback = result?.feedback[qIdx];
          const correctIndexes = feedback?.correctIndexes ?? (feedback ? [feedback.correctIndex] : []);
          const isCorrect = feedback && selected !== undefined && correctQuizAnswer(selected, correctIndexes);

          return (
            <section key={qIdx} className={s.question}>
              {questions.length === 1
                ? <h1 className={s.title}>{q.question}</h1>
                : <h2 className={s.questionText}><span className={s.qNum}>{qIdx + 1}.</span>{q.question}</h2>}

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
                  ? `Верно · ${result?.score ?? 0} балл.`
                  : `${correctTotal} из ${questions.length} верно`}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
