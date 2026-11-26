export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function readQuiz(value: string | null | undefined): QuizQuestion[] {
  try {
    const parsed: unknown = JSON.parse(value ?? '[]');
    if (!Array.isArray(parsed) || parsed.length > 100) return [];
    return parsed.map(item => {
      const correctIndex = item?.correctIndex ?? item?.correctAnswer;
      if (typeof item?.question !== 'string' || !Array.isArray(item.options)
          || !item.options.every((option: unknown) => typeof option === 'string')
          || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= item.options.length) {
        throw new TypeError('Invalid quiz question');
      }
      return {
        question: item.question,
        options: item.options,
        correctIndex,
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
      };
    });
  } catch {
    return [];
  }
}

export interface QuizFeedback {
  correctCount: number;
  feedback: { correctIndex: number; explanation: string }[];
}
