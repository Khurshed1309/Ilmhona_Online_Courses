'use client';

import { useId, useRef, useState, type Ref } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import s from './QuizStep.module.css';
import { correctQuizAnswer, type QuizAnswer, type QuizFeedback, type QuizQuestion } from '@/lib/quizzes';
import MarkdownView from './MarkdownView';

type PublicQuestion = Pick<QuizQuestion, 'question' | 'options' | 'multiple' | 'code'>;
type Result = QuizFeedback & { score: number };

function Inline({ value }: { value: string }) {
  return value.split(/(`[^`]+`)/g).map((part, index) => part.startsWith('`') && part.endsWith('`')
    ? <code key={index}>{part.slice(1, -1)}</code> : part);
}

export default function QuizStep({ quizDataJson, isCompleted = false, language, headingRef, onCheck }: {
  quizDataJson: string;
  isCompleted?: boolean;
  language: 'python' | 'cpp';
  headingRef: Ref<HTMLHeadingElement>;
  onCheck: (answers: QuizAnswer[]) => Promise<Result>;
}) {
  let questions: PublicQuestion[] = [];
  try {
    const data: unknown = JSON.parse(quizDataJson);
    if (Array.isArray(data)) questions = data;
  } catch {}

  const id = useId();
  const request = useRef(false);
  const [answers, setAnswers] = useState<Record<number, QuizAnswer>>({});
  const [checking, setChecking] = useState(false);
  const [review, setReview] = useState(isCompleted);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const answered = Object.values(answers).filter(answer => !Array.isArray(answer) || answer.length > 0).length;

  function select(index: number, option: number, multiple: boolean) {
    setAnswers(previous => {
      if (!multiple) return { ...previous, [index]: option };
      const existing = previous[index];
      const values = Array.isArray(existing) ? existing : [];
      return { ...previous, [index]: values.includes(option) ? values.filter(value => value !== option) : [...values, option] };
    });
  }

  async function check() {
    if (request.current || review || answered !== questions.length) return;
    request.current = true;
    setChecking(true);
    setError('');
    try {
      setResult(await onCheck(questions.map((_, index) => answers[index])));
      setReview(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось проверить ответы.');
    } finally {
      request.current = false;
      setChecking(false);
    }
  }

  function reset() {
    setAnswers({});
    setResult(null);
    setError('');
    setReview(false);
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  return (
    <div className={s.quiz}>
      <h1 id={id} ref={headingRef} tabIndex={-1} className={s.title}>
        {questions.length === 1 ? <Inline value={questions[0].question} /> : 'Проверка знаний'}
      </h1>
      {!questions.length && <p className="muted">В этом шаге нет вопросов.</p>}
      {questions.map((question, index) => {
        const answer = answers[index];
        const feedback = result?.feedback[index];
        const correct = feedback?.correctIndexes ?? (feedback ? [feedback.correctIndex] : []);
        const right = feedback && answer !== undefined && correctQuizAnswer(answer, correct);
        const promptId = questions.length === 1 ? id : id + '-' + index;

        return (
          <section key={index} className={s.question}>
            {questions.length > 1 && <h2 id={promptId} className={s.questionText}>{index + 1}. <Inline value={question.question} /></h2>}
            {question.code && <MarkdownView content={'```' + language + '\n' + question.code + '\n```'} />}
            <p className={s.hint}>{question.multiple ? 'Отметьте все верные варианты.' : 'Выберите один вариант.'}</p>
            <fieldset className={s.options} aria-labelledby={promptId} disabled={review || checking}>
              {question.options.map((option, optionIndex) => {
                const chosen = Array.isArray(answer) ? answer.includes(optionIndex) : answer === optionIndex;
                const mark = feedback && (correct.includes(optionIndex) ? 'right' : chosen ? 'wrong' : undefined);
                return (
                  <label key={optionIndex} className={s.option} data-mark={mark || undefined}>
                    <input type={question.multiple ? 'checkbox' : 'radio'} name={promptId}
                      checked={chosen} onChange={() => select(index, optionIndex, Boolean(question.multiple))} />
                    <span className={/^(?:print\(|input\(|std::|#include|for\s*\(|while\s*\()/.test(option) ? s.codeOption : undefined}><Inline value={option} /></span>
                    {mark && <span className={s.mark}>{mark === 'right'
                      ? <><Check size={15} aria-hidden /> Верно</> : <><X size={15} aria-hidden /> Неверно</>}</span>}
                  </label>
                );
              })}
            </fieldset>
            {feedback && <div className={s.explanation} data-right={right || undefined}>
              <strong>{right ? 'Верно.' : 'Неверно.'}</strong> <Inline value={feedback.explanation ?? ''} />
            </div>}
          </section>
        );
      })}

      {error && <p role="alert" className="alert alert-danger">{error}</p>}
      {!!questions.length && <div className={s.foot} aria-busy={checking}>
        {review ? (
          <>
            <p role="status" className={s.score}>{result ? `${result.correctCount} из ${questions.length} верно · ${result.score} балл.` : 'Тест пройден. Результат сохранён.'}</p>
            <button type="button" onClick={reset} className="btn btn-ghost btn-sm"><RotateCcw aria-hidden /> Пройти заново</button>
          </>
        ) : (
          <>
            <span className="muted">Отвечено {answered} из {questions.length}</span>
            <button type="button" onClick={() => void check()} disabled={answered !== questions.length || checking} className="btn btn-primary">
              {checking && <span className="button-spinner" aria-hidden />}
              {checking ? 'Проверяем…' : error ? 'Повторить проверку' : 'Проверить'}
            </button>
          </>
        )}
      </div>}
    </div>
  );
}
