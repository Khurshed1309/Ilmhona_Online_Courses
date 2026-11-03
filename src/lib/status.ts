// Подписи и цвет тега для статусов отправки кода (Submission.status)
const SUBMISSION_STATUS: Record<string, { label: string; tag: string }> = {
  ACCEPTED: { label: 'Принято', tag: 'tag-success' },
  PENDING: { label: 'На проверке', tag: 'tag-brand' },
  NEEDS_REVISION: { label: 'На доработку', tag: 'tag-warning' },
  WRONG_ANSWER: { label: 'Неверный ответ', tag: 'tag-danger' },
  COMPILATION_ERROR: { label: 'Ошибка компиляции', tag: 'tag-danger' },
  RUNTIME_ERROR: { label: 'Ошибка выполнения', tag: 'tag-danger' },
  TIME_LIMIT_EXCEEDED: { label: 'Превышено время', tag: 'tag-danger' },
  SAVED: { label: 'Сохранено', tag: '' },
};

export function submissionStatus(status: string) {
  return SUBMISSION_STATUS[status] || { label: status, tag: '' };
}
