'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export default function ModalDialog({ label, maxWidth, onClose, children }: {
  label: string;
  maxWidth: number;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} aria-label={label} className="modal native-modal" style={{ maxWidth }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {children}
    </dialog>
  );
}
