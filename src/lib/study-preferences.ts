'use client';

import { useEffect, useState } from 'react';

export function readStudyPreference<T>(key: string, fallback: T, parse: (value: unknown) => value is T): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('ilmhona:study:' + key) ?? 'null');
    return parse(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStudyPreference(key: string, value: unknown) {
  try { localStorage.setItem('ilmhona:study:' + key, JSON.stringify(value)); } catch {}
}

export const isStudyBoolean = (value: unknown): value is boolean => typeof value === 'boolean';
export const isStudyString = (value: unknown): value is string => typeof value === 'string';

export function useStudyPreference<T>(key: string, fallback: T, parse: (value: unknown) => value is T) {
  const [value, setValue] = useState(fallback);
  useEffect(() => setValue(readStudyPreference(key, fallback, parse)), [key, fallback, parse]);
  function update(next: T) {
    setValue(next);
    writeStudyPreference(key, next);
  }
  return [value, update] as const;
}
