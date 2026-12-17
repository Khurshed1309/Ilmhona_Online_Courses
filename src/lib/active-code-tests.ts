import type { TestCase } from './cpp-runner';

type CourseTest = TestCase & { origin?: string };

function diversity(test: CourseTest) {
  const input = test.input;
  const tokens = input.trim().split(/\s+/);
  return [input ? Math.floor(Math.log2(input.length)) : -1, input.split('\n').length,
    /[^\x00-\x7f]/.test(input), /(?:^|\s)0(?:\s|$)/.test(input), /-\d/.test(input),
    new Set(tokens).size < tokens.length,
    /^(?:[^\d\n]{1,24}|0)$/.test(test.expectedOutput) ? test.expectedOutput : test.expectedOutput.split('\n').length];
}

export function activeCodeTests(tests: CourseTest[], examplesOnly = false): CourseTest[] {
  const eligible = tests.filter(test => test && typeof test.input === 'string'
    && typeof test.expectedOutput === 'string' && (!examplesOnly || !test.isHidden));
  const goal = Math.ceil(eligible.length / 2);
  if (goal <= 0) return [];
  const signatures = new Set<string>();
  const duplicateCases: CourseTest[] = [];
  const candidates = eligible.filter(test => {
    const { isHidden, origin, description, codeRules, ...data } = test;
    const key = JSON.stringify([data, Boolean(isHidden && (test.outputProperty || test.resultFile))]);
    if (signatures.has(key)) {
      duplicateCases.push(test);
      return false;
    }
    signatures.add(key);
    return true;
  });
  const strict = candidates.findIndex(test => test.isHidden && test.outputProperty);
  const example = candidates.findIndex(test => !test.isHidden);
  const chosen = new Set<number>([strict >= 0 ? strict : Math.max(0, example)]);
  if (example >= 0 && chosen.size < goal) chosen.add(example);

  const profiles = candidates.map(diversity);
  while (chosen.size < Math.min(goal, candidates.length)) {
    let best = -1;
    let spread = -1;
    for (let index = 0; index < candidates.length; index++) {
      if (chosen.has(index)) continue;
      const distance = Math.min(...Array.from(chosen, other =>
        profiles[index].filter((feature, position) => feature !== profiles[other][position]).length));
      if (distance > spread) {
        spread = distance;
        best = index;
      }
    }
    chosen.add(best);
  }

  const selected = candidates.filter((_, index) => chosen.has(index));
  if (selected.length < goal) selected.push(...duplicateCases.slice(0, goal - selected.length));
  // A lesson-level rule may have been stored on a case that was removed.
  const rules = [...new Set(eligible.flatMap(test => test.codeRules ?? []))];
  if (rules.length) selected[0] = { ...selected[0], codeRules: rules };
  return selected;
}

export function readActiveCodeTests(raw: string | null | undefined, taskIndex = 0, examplesOnly = false) {
  try {
    const parsed = JSON.parse(raw ?? '[]');
    if (!Array.isArray(parsed)) return [];
    const groups = Array.isArray(parsed[0]?.testCases);
    const tests = groups ? (parsed[taskIndex] ?? parsed[0]).testCases : parsed;
    return Array.isArray(tests) ? activeCodeTests(tests, examplesOnly) : [];
  } catch {
    return [];
  }
}

export function publicCodeTest(test: CourseTest) {
  const { input, expectedOutput, description, origin, numericAbsoluteTolerance, numericRelativeTolerance,
    unorderedLines, ignoreFinalSpace, ignoreEmptyArtifact } = test;
  return { input, expectedOutput, description, origin, numericAbsoluteTolerance, numericRelativeTolerance,
    unorderedLines, ignoreFinalSpace, ignoreEmptyArtifact, isHidden: false };
}
