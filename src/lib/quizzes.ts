export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndexes: number[];
  multiple: boolean;
  explanation: string;
  code?: string;
}

export type QuizAnswer = number | number[];

function validIndexes(value: unknown, optionCount: number): value is number[] {
  return Array.isArray(value) && value.length > 0 && value.length <= optionCount &&
    new Set(value).size === value.length &&
    value.every(index => Number.isInteger(index) && index >= 0 && index < optionCount);
}

export function readQuiz(value: string | null | undefined): QuizQuestion[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    if (!Array.isArray(parsed) || parsed.length > 100) return [];
    return parsed.map(item => {
      const correctIndexes = item?.correctIndexes ?? [item?.correctIndex ?? item?.correctAnswer];
      const multiple = item?.multiple === true;
      if (typeof item?.question !== 'string' || !Array.isArray(item.options)
          || !item.options.every((option: unknown) => typeof option === 'string')
          || !validIndexes(correctIndexes, item.options.length) || (!multiple && correctIndexes.length !== 1)) {
        throw new TypeError('Invalid quiz question');
      }
      return {
        question: item.question,
        options: item.options,
        correctIndexes,
        multiple,
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
        ...(typeof item.code === 'string' ? { code: item.code } : {}),
      };
    });
  } catch {
    return [];
  }
}

export function validQuizAnswer(answer: unknown, question: QuizQuestion): answer is QuizAnswer {
  return question.multiple
    ? validIndexes(answer, question.options.length)
    : validIndexes([answer], question.options.length);
}

export function correctQuizAnswer(answer: QuizAnswer, correctIndexes: number[]): boolean {
  const selected = Array.isArray(answer) ? answer : [answer];
  return selected.length === correctIndexes.length && correctIndexes.every(index => selected.includes(index));
}

export interface QuizFeedback {
  correctCount: number;
  feedback: { correctIndex: number; correctIndexes: number[]; explanation: string }[];
}
