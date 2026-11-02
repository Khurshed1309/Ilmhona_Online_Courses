import { LessonData } from "./types";
import { week1Lessons } from "./week1";
import { week2Lessons } from "./week2";
import { week3Lessons } from "./week3";
import { week4Lessons } from "./week4";
import { week5Lessons } from "./week5";
import { week6Lessons } from "./week6";
import { week7Lessons } from "./week7";
import { week8Lessons } from "./week8";

export * from "./types";

export const allLessons: LessonData[] = [
  ...week1Lessons,
  ...week2Lessons,
  ...week3Lessons,
  ...week4Lessons,
  ...week5Lessons,
  ...week6Lessons,
  ...week7Lessons,
  ...week8Lessons
];

export function getLessonById(lessonNum: number): LessonData | undefined {
  return allLessons.find(l => l.lessonNum === lessonNum);
}

export function getLessonsByModule(moduleNumber: number): LessonData[] {
  return allLessons.filter(l => l.weekIndex === moduleNumber - 1);
}

export const modulesMeta = [
  { moduleNumber: 1, title: "Модуль 1. Введение в программирование и C++" },
  { moduleNumber: 2, title: "Модуль 2. Переменные, типы данных и ввод-вывод" },
  { moduleNumber: 3, title: "Модуль 3. Управляющие конструкции и ветвления" },
  { moduleNumber: 4, title: "Модуль 4. Циклы и итерации" },
  { moduleNumber: 5, title: "Модуль 5. Функции и декомпозиция кода" },
  { moduleNumber: 6, title: "Модуль 6. Одномерные массивы и базовые алгоритмы" },
  { moduleNumber: 7, title: "Модуль 7. Строки std::string и символьная арифметика" },
  { moduleNumber: 8, title: "Модуль 8. Финальный проект и архитектура программ" }
];
