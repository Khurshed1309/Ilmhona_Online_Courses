import type { TestCase } from './cpp-runner.ts';

type LessonTest = TestCase & { origin?: string };

function isTest(value: unknown): value is LessonTest {
  return Boolean(value && typeof value === 'object' && 'input' in value && typeof value.input === 'string'
    && 'expectedOutput' in value && typeof value.expectedOutput === 'string');
}

function features(test: LessonTest) {
  const { input, expectedOutput } = test;
  const words = input.trim() ? input.trim().split(/\s+/) : [];
  const numbers = words.filter(word => /^[-+]?\d+(?:\.\d+)?$/.test(word)).map(Number);
  const result = new Set<string>([
    'output:' + (expectedOutput.length <= 22 && !/\d/.test(expectedOutput) ? expectedOutput : 'length:' + Math.floor(Math.log2(1 + expectedOutput.length))),
    'lines:' + Math.floor(Math.log2(input.split('\n').length)),
    'words:' + Math.floor(Math.log2(1 + words.length)),
  ]);
  if (!input) result.add('empty');
  if (words.length > 1 && new Set(words).size < words.length) result.add('repeated');
  if (numbers.some(n => n === 0)) result.add('zero');
  if (numbers.some(n => n === 1 || n === -1)) result.add('unit');
  if (numbers.some(n => n < 0)) result.add('negative');
  if (numbers.some(n => !Number.isInteger(n))) result.add('fraction');
  if (numbers.length) result.add('magnitude:' + Math.floor(Math.log10(1 + Math.max(...numbers.map(Math.abs)))));
  if (/[^\x00-\x7f]/.test(input)) result.add('unicode');
  if (/[^\p{L}\p{N}\s]/u.test(input)) result.add('punctuation');
  if (/^[ \t]|[ \t]$|[ \t]{2}/m.test(input)) result.add('spaces');
  for (const file of test.fixtures ?? []) result.add('file:' + file.name);
  if (test.oopProbe) {
    try {
      const operations: [string, ...unknown[]][] = JSON.parse(input);
      for (const [verb, subject] of operations) {
        result.add('operation:' + verb);
        if (typeof subject === 'string' && verb !== 'demo') result.add('operation:' + verb + ':' + subject);
      }
    } catch {
      // Keep malformed probe data available to the grader's validation.
    }
  }
  return result;
}

function signature(test: LessonTest) {
  const { input, expectedOutput, origin, description, isHidden, ...checks } = test;
  // Old visibility participates in the semantics of property and file checks.
  return JSON.stringify([input, expectedOutput, checks, Boolean(isHidden && (test.outputProperty || test.resultFile))]);
}

function coverageRequirements(test: LessonTest) {
  return [
    ...(test.codeRules ?? []).map(rule => 'rule:' + rule),
    ...(test.outputProperty ? ['property:' + test.outputProperty + ':' + Boolean(test.isHidden)] : []),
    ...(test.fixtures?.length ? ['fixtures'] : []),
  ];
}

export function selectLessonTests(raw: string | null | undefined, { taskIndex = 0, examplesOnly = false } = {}) {
  let original: unknown;
  try { original = JSON.parse(raw ?? '[]'); } catch { return []; }
  if (!Array.isArray(original)) return [];
  const group = original[taskIndex] ?? original[0];
  const tests: unknown[] = Array.isArray(original[0]?.testCases) && Array.isArray(group?.testCases) ? group.testCases : original;
  const eligible = tests.filter(isTest).filter(test => !examplesOnly || !test.isHidden);
  const signatures = new Set<string>();
  const candidates = eligible.filter(test => {
    const key = signature(test);
    if (signatures.has(key)) return false;
    signatures.add(key);
    return true;
  });
  const goal = Math.min(candidates.length, Math.max(3, Math.ceil(eligible.length / 2)));
  if (candidates.length <= goal) return candidates;
  const profiles = candidates.map(features);
  const selected = new Set<number>();
  const firstExample = candidates.findIndex(test => !test.isHidden);
  selected.add(Math.max(0, firstExample));
  const requirements = new Set(coverageRequirements(candidates[Math.max(0, firstExample)]));
  candidates.forEach((test, index) => {
    const required = coverageRequirements(test);
    if (required.some(requirement => !requirements.has(requirement))) {
      selected.add(index);
      required.forEach(requirement => requirements.add(requirement));
    }
  });
  while (selected.size < goal) {
    let best = -1;
    let bestDistance = -1;
    for (let index = 0; index < candidates.length; index++) {
      if (selected.has(index)) continue;
      let nearest = 1;
      for (const other of selected) {
        const left = profiles[index];
        const right = profiles[other];
        const shared = [...left].filter(feature => right.has(feature)).length;
        nearest = Math.min(nearest, 1 - shared / (left.size + right.size - shared));
      }
      if (nearest > bestDistance) {
        best = index;
        bestDistance = nearest;
      }
    }
    selected.add(best);
  }
  return candidates.filter((_, index) => selected.has(index));
}

const propertyLabels: Record<string, string> = {
  coin: 'каждая строка содержит «Орел» или «Решка»', dice: 'каждая строка содержит целое число от 1 до 6',
  letters: 'ответы состоят из латинских букв и имеют заданную длину',
  lottery: 'в строке 7 разных чисел от 1 до 49 по возрастанию',
  ipv4: 'четыре числа от 0 до 255 через точку без ведущих нулей',
  latveria: 'номер в формате двух заглавных латинских букв, числа, подчёркивания, числа и двух букв',
  passwords: 'пароли заданной длины из разрешённых символов',
  'mixed-passwords': 'пароли заданной длины с цифрами, строчными и заглавными буквами',
  'random-file-integers': 'случайные целые числа в файле в указанном диапазоне',
  anagram: 'перестановка букв исходного слова, отличная от него',
  bingo: 'карточка 5 × 5 с нулём в центре и разными числами от 1 до 75',
  'secret-friend': 'взаимно однозначное распределение участников, без назначения самому себе',
  'random-line': 'строка из указанного файла', 'random-name': 'имя и фамилия из указанных файлов',
};

const ruleLabels: Record<string, string> = {
  for1: 'использовать цикл for', for3: 'использовать ровно три цикла for',
  'nested-for': 'использовать вложенные циклы for', 'nested-while': 'использовать вложенные циклы while',
  'sequence-print': 'вывести числа отдельными аргументами print',
  continue: 'использовать continue', listcomp: 'использовать списочное выражение', slice: 'использовать срез',
  format: 'использовать .format()', fstring: 'использовать f-строку',
  'set-difference': 'использовать разность множеств', 'dict-output': 'создать словарь',
  'random-sampling': 'генерировать данные функциями модуля random', base: 'использовать bin(), oct() и hex()',
};

export function expectedLessonOutput(test: TestCase): string {
  if (!test.outputProperty) return test.expectedOutput;
  const label = propertyLabels[test.outputProperty] ?? 'результат соответствует правилам из условия';
  const variation = test.isHidden && test.outputProperty !== 'anagram'
    ? ' При повторных вызовах проверяется разнообразие результатов.' : '';
  return label + '.' + variation;
}

export function publicLessonTest(test: LessonTest) {
  return {
    input: test.input,
    expectedOutput: test.expectedOutput,
    expectedDisplay: expectedLessonOutput(test),
    probe: test.oopProbe,
    propertyCheck: Boolean(test.outputProperty),
    origin: test.origin,
    description: test.description,
    inputLabel: test.oopProbe ? 'Операции с объектами (JSON)' : test.seededSampling ? 'Начальное значение генератора' :
      test.functionName || test.exerciseVariables?.length ? 'Вызовы и данные проверки' : 'Входные данные',
    fixtures: test.fixtures?.map(({ name, content }) => ({ name, content })),
    resultFile: test.resultFile,
    requirements: test.codeRules?.map(rule => rule.startsWith('function:')
      ? 'объявить функцию ' + rule.slice('function:'.length) : ruleLabels[rule] ?? rule),
    numericAbsoluteTolerance: test.numericAbsoluteTolerance,
    numericRelativeTolerance: test.numericRelativeTolerance,
    unorderedLines: test.unorderedLines,
    ignoreFinalSpace: test.ignoreFinalSpace,
    normalizeHorizontalSpace: test.normalizeHorizontalSpace,
    compareListTokens: test.compareListTokens,
    ignoreEmptyArtifact: test.ignoreEmptyArtifact,
  };
}
