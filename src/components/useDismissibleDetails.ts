'use client';

import { useEffect, useRef } from 'react';

export function useDismissibleDetails() {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const element = details.current;
      if (element?.open && !element.contains(event.target as Node)) element.open = false;
    }
    function escape(event: KeyboardEvent) {
      const element = details.current;
      if (event.key !== 'Escape' || event.defaultPrevented || !element?.open || !element.contains(document.activeElement)) return;
      event.preventDefault();
      element.open = false;
      element.querySelector('summary')?.focus();
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  return details;
}
