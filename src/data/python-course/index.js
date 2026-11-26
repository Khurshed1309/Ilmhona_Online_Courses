const { intro, input } = require('./basics');
const legacyTitles = [
  'Введение', 'Ввод и вывод данных', 'Условный оператор', 'Типы данных',
  'Циклы for и while', 'Строки', 'Списки', 'Функции',
];
const legacyModules = [
  require('../python/module-0.json'), require('../python/module-1.json'),
  require('../python/module-2.json'), require('../python/module-3.json'),
  require('../python/module-4.json'), require('../python/module-5.json'),
  require('../python/module-6.json'), require('../python/module-7.json'),
].map((lessons, index) => ({ title: legacyTitles[index], lessons }));

// New lessons follow the existing ones in each module, preserving every old URL.
const modules = [
  ['Старт в Ilmhona', intro],
  ['Ввод, вывод и целочисленная арифметика', input],
  ['Условия и логика', require('./conditions')],
  ['Числа, строки и модуль math', require('./types')],
  ['Циклы и отладка', require('./loops')],
  ['Работа с текстом', require('./strings')],
  ['Списки и сортировка', require('./lists')],
  ['Функции и композиция', require('./functions')],
  ['Учебные мини-проекты', require('./projects')],
].map(([title, lessons], moduleIndex) => ({
  title,
  lessons: lessons.map((lesson, lessonIndex) => ({
    ...lesson,
    id: legacyModules[moduleIndex]?.lessons[lessonIndex]?.id ?? 'python-ilmhona-' + lesson.key,
    steps: lesson.steps.map(step => ({ ...step, key: 'il26-' + step.key })),
  })),
}));

const lessonCount = modules.reduce((sum, module) => sum + module.lessons.length, 0);
module.exports = { modules, legacyModules, lessonCount };
