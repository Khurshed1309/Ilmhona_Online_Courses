const reading = require('./reading');

const difficulties = ['Очень простая', 'Простая', 'Средняя', 'Сложная', 'Повышенной сложности'];

function theory(title, material, code, output, analysis, mistake) {
  return { title, material, code, output: String(output), analysis, mistake };
}

function single(question, answer, distractors, explanation) {
  return { question, options: [answer, ...distractors], correctIndexes: [0], explanation };
}

function multi(question, answers, distractors, explanation) {
  return {
    question, options: [...answers, ...distractors],
    correctIndexes: answers.map((_, index) => index), multiple: true, explanation,
  };
}

function task(title, description, input, output, solutionCode, tests, extra = {}) {
  return {
    title, description, input, output, solutionCode, ...extra,
    testCases: tests.map(([stdin, expected], index) => ({
      input: stdin === null ? '' : String(stdin) + '\n',
      expectedOutput: expected === null ? '' : String(expected) + '\n',
      isHidden: index >= 2,
    })),
  };
}

// Position answers reproducibly so examples written first don't always appear first.
function mix(question, offset) {
  const count = question.options.length;
  const start = offset % count;
  const options = Array.from({ length: count }, (_, i) => question.options[(i + start) % count]);
  return { ...question, options, correctIndexes: question.correctIndexes.map(i => (i - start + count) % count).sort((a, b) => a - b) };
}

function lesson(key, title, takeaway, notes, questions, tasks) {
  if (notes.length !== 2 || questions.length !== 4 || tasks.length !== 5) {
    throw new Error(key + ': нужно 2 блока теории, 4 авторских вопроса и 5 задач с кодом');
  }
  if (!reading[key]) throw new Error('Не хватает дополнительного разбора: ' + key);
  const [readingTitle, readingText] = reading[key];
  const heading = ['## Цели урока', '', ...notes.map(note => '- ' + note.title + '.'), ''];
  const theorySteps = notes.map((note, index) => ({
    key: 'theory-' + (index + 1),
    stepType: 'THEORY',
    title: note.title,
    content: [
      ...(index === 0 ? heading : []),
      note.material, '', '### Разбор на примере', '',
      '```python', note.code, '```', '', 'Результат выполнения', '',
      '```text', note.output, '```', '', '### Что происходит по шагам', '', note.analysis, '',
      '### Частая ошибка', '', '> ' + note.mistake, '',
      ...(index === notes.length - 1
        ? ['### ' + readingTitle, '', readingText, '', '### Закрепление', '', takeaway]
        : []),
      ...(key === 'first-run' && index === 0
        ? ['', '### О программе', '',
          'Порядок тем и форматы учебной практики адаптированы по [курсу «Поколение Python» команды BEEGEEK](https://stepik.org/course/58852/syllabus) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). Тексты, условия и примеры написаны для Ilmhona.']
        : []),
    ].join('\n'),
  }));
  const traceQuestions = notes.map(note => {
    const correct = note.output === '' ? 'Пустая строка' : note.output;
    const lines = (note.output || '').split('\n');
    const reversed = lines.length > 1 ? lines.slice().reverse().join('\n') : correct + '\n' + correct;
    const distractor = reversed === correct || reversed === 'Программа завершится с ошибкой.' ? 'Фрагмент ничего не напечатает.' : reversed;
    return {
      ...single('Что выведет пример «' + note.title.toLowerCase() + '»?', correct, [distractor, 'Программа завершится с ошибкой.'], note.analysis),
      code: note.code,
    };
  });
  const shuffleKey = Array.from(key).reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  function quiz(question, index, home = false) {
    return {
      key: (home ? 'home-' : 'practice-question-') + (index + 1),
      title: home ? 'ДЗ · ' + difficulties[index] + ' · ' + question.question : question.question,
      content: '', stepType: 'QUIZ', quizData: [mix(question, shuffleKey + index)], maxScore: 2 + index,
    };
  }
  function exercise(item, index, home = false) {
    return {
      key: (home ? 'home-' : 'practice-code-') + (index + 1),
      title: home ? 'ДЗ · ' + difficulties[index] + ' · ' + item.title : item.title,
      stepType: 'CODE_PRACTICE',
      content: [
        '#### Условие задачи', '', item.description, '',
        '#### Входные данные', '', item.input || 'Входных данных нет.', '',
        '#### Выходные данные', '', item.output,
        ...(item.hint ? ['', '> 💡 ' + item.hint] : []),
      ].join('\n'),
      starterCode: item.starter ?? '# Напишите решение здесь\n',
      solutionCode: item.solutionCode,
      testCases: item.testCases,
      maxScore: home ? [2, 3, 5, 8, 10][index] : 5,
    };
  }
  return {
    key, title, description: takeaway, examples: notes.map(({ code, output }) => ({ code, output })),
    steps: [
      ...theorySteps,
      ...[questions[0], traceQuestions[0], questions[1], traceQuestions[1]].map((question, index) => quiz(question, index)),
      ...tasks.slice(0, 2).map((item, index) => exercise(item, index)),
      quiz(questions[2], 0, true),
      quiz(questions[3], 1, true),
      ...tasks.slice(2).map((item, index) => exercise(item, index + 2, true)),
    ],
  };
}

module.exports = { theory, single, multi, task, lesson };
