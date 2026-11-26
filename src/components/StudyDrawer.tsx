'use client';

import { forwardRef, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import s from './StudyDrawer.module.css';

export default forwardRef<HTMLDialogElement, { title: string; children: ReactNode }>(
  function StudyDrawer({ title, children }, ref) {
    const id = useId();
    return (
      <dialog ref={ref} aria-labelledby={id} className={s.drawer}
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}>
        <div className={s.inner}>
          <header>
            <h2 id={id}>{title}</h2>
            <form method="dialog"><button type="submit" className="icon-btn" aria-label="Закрыть"><X size={18} /></button></form>
          </header>
          <div className={s.content}>{children}</div>
        </div>
      </dialog>
    );
  }
);
