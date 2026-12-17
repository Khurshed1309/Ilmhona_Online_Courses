export type StepikKind = 'text' | 'code' | 'choice' | 'string' | 'number' | 'matching' | 'fill-blanks' | 'sorting' | 'table' | 'video';

export type StepikInteraction =
  | { kind: 'choice'; options: string[]; multiple: boolean }
  | { kind: 'string' | 'number' }
  | { kind: 'matching'; prompts: string[]; options: string[] }
  | { kind: 'fill-blanks'; segments: string[]; options: string[][] }
  | { kind: 'sorting'; options: string[] }
  | { kind: 'table'; rows: string[]; columns: string[]; multiple: boolean };

export interface StepikData {
  sourceId: number;
  kind: StepikKind;
  grading: 'verified' | 'examples' | 'unavailable';
  video: string | null;
  gradingOrigin?: 'ilmhona' | 'stepik' | null;
  materialOrigin?: 'ilmhona' | null;
  survey?: boolean;
  missing: string[];
  methodReview?: boolean;
  interaction?: StepikInteraction;
}

type Key = string | (string | number | number[])[];
type PrivateStepik = StepikData & { sourceUrl: string; accepted?: Key[]; tolerance?: number; comparison?: 'literal' | 'hexadecimal' };

export const stepikLabels: Record<string, string> = {
  THEORY: 'Теория', VIDEO: 'Видео', CODE_PRACTICE: 'Программирование',
  STEPIK_CHOICE: 'Выбор ответа', STEPIK_STRING: 'Текстовый ответ', STEPIK_NUMBER: 'Числовой ответ',
  STEPIK_MATCHING: 'Соответствие', STEPIK_FILL_BLANKS: 'Заполнение пропусков',
  STEPIK_SORTING: 'Сортировка', STEPIK_TABLE: 'Таблица',
};

export const isStepikStep = (id: string) => /^stepik-[1-9][0-9]*-step-\d+$/.test(id);

export function readStepik(id: string, raw: string | null): PrivateStepik | null {
  if (!isStepikStep(id) || !raw) return null;
  try {
    const data: PrivateStepik = JSON.parse(raw);
    return Number.isSafeInteger(data.sourceId) && id.endsWith('-step-' + data.sourceId) ? data : null;
  } catch { return null; }
}

export function stepikExamplesOnly(id: string, raw: string | null): boolean {
  return isStepikStep(id) && !id.startsWith('stepik-58852-') && readStepik(id, raw)?.grading === 'examples';
}

export function publicStepik(id: string, raw: string | null): StepikData | null {
  const data = readStepik(id, raw);
  if (!data) return null;
  const { sourceId, kind, grading, gradingOrigin, materialOrigin, survey, video, missing, interaction, methodReview } = data;
  return { sourceId, kind, grading, gradingOrigin, materialOrigin, survey, video, missing, interaction, methodReview };
}

const decimalPattern = /^([+-]?)(?:(\d+)(?:[.,](\d*))?|[.,](\d+))(?:e([+-]?\d+))?$/i;

function canonicalDecimal(text: string): string | null {
  const match = text.match(decimalPattern);
  if (!match) return null;
  const [, sign, integer = '', afterInteger, afterSeparator, rawExponent = '0'] = match;
  const fraction = afterInteger ?? afterSeparator ?? '';
  const digits = (integer + fraction).replace(/^0+/, '');
  if (!digits) return '0';
  const significant = digits.replace(/0+$/, '');
  const exponent = BigInt(rawExponent) - BigInt(fraction.length) + BigInt(digits.length - significant.length);
  return (sign === '-' ? '-' : '') + significant + 'e' + exponent;
}

export function checkStepik(data: PrivateStepik | null, answer: unknown): boolean | null {
  const { interaction, accepted } = data ?? {};
  if (data?.grading !== 'verified' || !interaction) return null;
  if (data.survey && interaction.kind === 'choice') {
    return Array.isArray(answer) && (interaction.multiple ? answer.length > 0 : answer.length === 1)
      && new Set(answer).size === answer.length
      && answer.every(value => Number.isInteger(value) && value >= 0 && value < interaction.options.length);
  }
  if (!accepted?.length) return null;
  if (data.comparison === 'literal') {
    return typeof answer === 'string' && accepted.includes(answer.trim());
  }
  if (data.comparison === 'hexadecimal') {
    return typeof answer === 'string' && /^[0-9a-f]+$/i.test(answer.trim()) && accepted.includes(answer.trim().toUpperCase());
  }
  if (interaction.kind === 'string') {
    if (typeof answer !== 'string') return false;
    const normalized = answer.replace(/\r\n/g, '\n');
    return accepted.includes(normalized) || accepted.includes(normalized.replace(/\n$/, ''));
  }
  if (interaction.kind === 'number') {
    if (typeof answer !== 'string' || answer.length > 4096) return false;
    const normalized = canonicalDecimal(answer.trim());
    if (normalized === null) return false;
    const tolerance = data.tolerance ?? 0;
    if (!tolerance) return accepted.some(expected => typeof expected === 'string' && canonicalDecimal(expected) === normalized);
    const value = Number(answer.replace(',', '.'));
    return Number.isFinite(value) && accepted.some(expected =>
      typeof expected === 'string' && Math.abs(value - Number(expected)) <= tolerance);
  }
  function canonical(value: unknown): string | undefined {
    if (interaction?.kind === 'choice' && Array.isArray(value) && value.every(Number.isInteger)) {
      return JSON.stringify([...value].sort((a, b) => a - b));
    }
    if (interaction?.kind === 'table' && Array.isArray(value) && value.every(row => Array.isArray(row) && row.every(Number.isInteger))) {
      return JSON.stringify(value.map(row => [...row].sort((a, b) => a - b)));
    }
    return JSON.stringify(value);
  }
  return accepted.some(expected => canonical(expected) === canonical(answer));
}
