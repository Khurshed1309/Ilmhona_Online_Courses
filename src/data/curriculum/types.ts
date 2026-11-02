export interface CodeExample {
  id: string;
  title: string;
  description: string;
  code: string;
  explanationLines: { line: string; explanation: string }[];
  output: string;
  whyItWorks: string;
}

export interface PracticeTask {
  id: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  title: string;
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints?: string;
  sampleCases: { input: string; output: string; explanation?: string }[];
  starterCode: string;
  solutionCode?: string;
  testCases: { input: string; expectedOutput: string; isHidden?: boolean; description?: string }[];
}

export interface QuizItem {
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface HomeworkTask {
  title: string;
  difficulty: 'Базовый' | 'Средний' | 'Повышенный';
  description: string;
  inputFormat: string;
  outputFormat: string;
  sample: string;
  hints?: string;
}

export interface LessonSummary {
  takeaways: string[];
  keyConstructs: { construct: string; syntax: string; description: string }[];
  skillsChecklist: string[];
}

export interface LessonData {
  lessonNum: number;
  weekIndex: number; // 0..7
  title: string;
  shortDesc: string;
  estimatedMinutes: number;
  goals: {
    whatLearn: string[];
    skills: string[];
    competencies: string[];
  };
  theorySections: {
    id: string;
    title: string;
    icon?: string;
    content: string; // Markdown
  }[];
  beginnerMistakes: {
    title: string;
    badCode: string;
    goodCode: string;
    explanation: string;
  }[];
  teacherTips: string[];
  examples: CodeExample[]; // 5-7 examples
  practiceTasks: PracticeTask[]; // 8-10 tasks
  quiz: QuizItem[]; // 10-15 questions
  homework: HomeworkTask[]; // 3-5 tasks
  summary: LessonSummary;
}

