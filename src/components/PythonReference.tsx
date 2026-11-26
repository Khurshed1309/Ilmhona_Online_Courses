'use client';

import { useState } from 'react';
import MarkdownView from './MarkdownView';

export default function PythonReference({ stepId }: { stepId: string }) {
  const [code, setCode] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    if (code) {
      setOpen(value => !value);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/course/solution/' + encodeURIComponent(stepId));
      const data = await response.json();
      if (!response.ok || typeof data.code !== 'string') {
        throw new Error(data.error || 'Не удалось загрузить эталонное решение.');
      }
      setCode(data.code);
      setOpen(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось загрузить эталонное решение.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card-pad" aria-label="Эталонное решение">
      <button type="button" className="btn btn-secondary" onClick={toggle} aria-expanded={open} disabled={loading}>
        {loading ? 'Загрузка…' : open ? 'Скрыть эталонное решение' : 'Показать эталонное решение'}
      </button>
      {error && <p role="alert">{error}</p>}
      {open && <MarkdownView content={`\`\`\`python\n${code}\n\`\`\``} />}
    </section>
  );
}
