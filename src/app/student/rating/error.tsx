'use client';
import LoadError from '@/components/LoadError';
export default function ErrorPanel({ reset }: { reset: () => void }) {
  return (
    <div className="page">
      <LoadError message="Не удалось загрузить рейтинг." onRetry={reset} />
    </div>
  );
}
