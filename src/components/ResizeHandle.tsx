'use client';

import { type KeyboardEvent } from 'react';

interface Props {
  orientation: 'vertical' | 'horizontal';
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  className: string;
  onChange: (value: number) => void;
  valueAt: (x: number, y: number) => number;
  onReset: () => void;
}

export default function ResizeHandle({ orientation, label, value, min, max, step = 4, className, onChange, valueAt, onReset }: Props) {
  const update = (next: number) => onChange(Math.round(Math.min(max, Math.max(min, next))));
  function onKeyDown(event: KeyboardEvent) {
    const grow = orientation === 'vertical' ? 'ArrowRight' : 'ArrowUp';
    const shrink = orientation === 'vertical' ? 'ArrowLeft' : 'ArrowDown';
    if (event.key === grow) update(value + step);
    else if (event.key === shrink) update(value - step);
    else if (event.key === 'Home') update(min);
    else if (event.key === 'End') update(max);
    else return;
    event.preventDefault();
  }

  return <div role="separator" aria-label={label} aria-orientation={orientation}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={value + '%'} tabIndex={0}
    className={className} onKeyDown={onKeyDown} onDoubleClick={onReset}
    onPointerDown={event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.focus();
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) update(valueAt(event.clientX, event.clientY));
    }} />;
}
