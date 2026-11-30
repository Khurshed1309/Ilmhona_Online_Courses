export const executionLabels = {
  auth: 'Проверяем доступ',
  loading: 'Загружаем задание',
  queued: 'Ожидание в очереди',
  preparing: 'Подготовка среды',
  compiling: 'Компиляция',
  linking: 'Компоновка',
  running: 'Выполнение',
  grading: 'Проверка тестов',
  saving: 'Сохранение результата',
} as const;

export type ExecutionStage = keyof typeof executionLabels;
export type ExecutionEvent = { stage: ExecutionStage; completed?: number; total?: number };
export type ExecutionProgress = (event: ExecutionEvent) => void;
export const executionStreamType = 'application/x-ndjson';
