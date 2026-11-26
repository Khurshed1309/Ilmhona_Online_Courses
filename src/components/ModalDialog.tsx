'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function ModalDialog({ label, maxWidth, onClose, children }: {
  label: string;
  maxWidth: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const fallback = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      if (fallback.current) clearTimeout(fallback.current);
      dialog?.close();
    };
  }, []);

  function close(animated: boolean) {
    const dialog = ref.current;
    if (!dialog?.open) return;
    if (!animated || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (fallback.current) clearTimeout(fallback.current);
      dialog.close();
      onClose();
      return;
    }
    if (dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    fallback.current = setTimeout(() => close(false), 300);
  }

  return (
    <dialog ref={ref} aria-label={label} className="modal native-modal" style={{ maxWidth }}
      onCancel={event => { event.preventDefault(); close(true); }}
      onAnimationEnd={event => {
        if (event.target === event.currentTarget && event.animationName === 'motion-exit') close(false);
      }}
      onClick={event => {
        if (event.target === event.currentTarget || (event.target as Element).closest('[data-close-dialog]')) close(true);
      }}>
      {children}
    </dialog>
  );
}
