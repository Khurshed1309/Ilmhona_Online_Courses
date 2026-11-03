// Общие демо-данные для трёх концептов дизайна, чтобы сравнивать их на одинаковом контенте.

export const student = { name: 'Дмитрий Иванов', group: 'CPP2026', streak: 5, xp: 1840 };

export const weeks = [
  { num: 1, title: 'Знакомство с C++', done: 3 },
  { num: 2, title: 'Переменные и типы данных', done: 3 },
  { num: 3, title: 'Условные конструкции', done: 0, current: true },
  { num: 4, title: 'Циклы', done: 0 },
  { num: 5, title: 'Функции', done: 0 },
  { num: 6, title: 'Массивы и строки', done: 0 },
  { num: 7, title: 'Закрепление и алгоритмика', done: 0 },
  { num: 8, title: 'Итоговый проект', done: 0 },
];

export const completedLessons = 6;
export const totalLessons = 24;

export const currentLesson = {
  num: 7,
  title: 'Логические выражения и операторы сравнения',
  week: 3,
  minutes: 90,
};

export type StepType = 'theory' | 'example' | 'quiz' | 'code' | 'final';

export const steps: { type: StepType; title: string; done?: boolean }[] = [
  { type: 'theory', title: 'Логические выражения', done: true },
  { type: 'theory', title: 'Шесть операторов сравнения', done: true },
  { type: 'theory', title: 'Ошибка новичков: = против ==' },
  { type: 'quiz', title: 'Проверь себя' },
  { type: 'example', title: 'Сравнение двух чисел' },
  { type: 'example', title: 'Чётность через bool' },
  { type: 'example', title: 'Символы и ASCII' },
  { type: 'example', title: 'Сравнение строк' },
  { type: 'quiz', title: 'Мини-тест' },
  { type: 'code', title: 'Равенство двух чисел' },
  { type: 'code', title: 'Строгое превосходство' },
  { type: 'code', title: 'Отрицательное число' },
  { type: 'code', title: 'Оканчивается на 7' },
  { type: 'code', title: 'Заглавная буква A–Z' },
  { type: 'code', title: 'Неравенство треугольника' },
  { type: 'final', title: 'Итоги урока' },
];

export const currentStep = 2;

export const deadlines = [
  { id: 'ДЗ 7.1', title: 'Билет на аттракцион', due: 'завтра, 23:59', urgent: true },
  { id: 'ДЗ 7.2', title: 'Счастливый номер', due: 'пт, 23:59' },
  { id: 'ДЗ 7.3', title: 'Точка внутри круга', due: 'вс, 23:59' },
];

export const helloCode = `#include <iostream>

int main() {
    std::cout << "Salom, Ilmhona!\\n";
    return 0;
}`;
export const helloOutput = 'Salom, Ilmhona!';

export const bugCode = `int x = 7;
if (x = 10) {          // присваивание, а не сравнение!
    cout << "x равен 10\\n";
}
cout << "x = " << x;`;
export const bugOutput = 'x равен 10\nx = 10';

export const quiz = {
  question: 'Что выведет программа выше, если заменить = на == ?',
  options: ['x равен 10, x = 10', 'x = 7', 'Ошибка компиляции', 'Ничего'],
  correct: 1,
};

// Минимальная подсветка C++ для макетов: класс токена → стиль задаёт каждый концепт.
export type TokenClass = 'kw' | 'type' | 'str' | 'com' | 'num' | 'pp' | 'op' | 'plain';

const TOKEN_RE =
  /(\/\/.*$)|("(?:\\.|[^"\\])*")|(#\w+(?:\s*<[^>]+>)?)|\b(if|else|return|using|namespace|for|while)\b|\b(int|double|char|bool|void|std|cout|cin)\b|\b(\d+)\b|(<<|>>|==|=)/gm;

const GROUP_CLASS: TokenClass[] = ['com', 'str', 'pp', 'kw', 'type', 'num', 'op'];

export function tokenize(line: string): { text: string; cls: TokenClass }[] {
  const out: { text: string; cls: TokenClass }[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN_RE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ text: line.slice(last, idx), cls: 'plain' });
    const group = m.slice(1).findIndex(Boolean);
    out.push({ text: m[0], cls: GROUP_CLASS[group] });
    last = idx + m[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), cls: 'plain' });
  return out;
}
