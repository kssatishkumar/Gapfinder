import { useEffect, useRef } from 'react';

/* An in-page yes/no dialog. Used instead of window.confirm(), which some browsers and
   embedded views block or answer "Cancel" without showing anything. */
export function ConfirmDialog({ title, message, confirmLabel, danger, onConfirm, onCancel }: {
  title: string; message: string; confirmLabel: string; danger?: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); last?.focus?.(); };
  }, [onCancel]);

  return (
    <div className="site-dialog-scrim" onClick={onCancel}>
      <div className="site-dialog" role="alertdialog" aria-modal="true" aria-labelledby="site-dialog-title"
        aria-describedby="site-dialog-msg" onClick={e => e.stopPropagation()}>
        <h2 id="site-dialog-title">{title}</h2>
        <p id="site-dialog-msg">{message}</p>
        <div className="site-dialog-actions">
          <button type="button" className="site-dialog-btn" ref={cancelRef} onClick={onCancel}>Cancel</button>
          <button type="button" className={`site-dialog-btn primary${danger ? ' danger' : ''}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
