import { useEffect } from 'react';
import Icon from './Icon.jsx';

export default function DialogModal({ title, children, onClose }) {
  useEffect(() => {
    if (!title) return undefined;
    const closeOnEscape = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [title, onClose]);
  if (!title) return null;
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#191c1e66] p-lg" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="dialog-title" aria-modal="true" className="max-h-[85vh] w-full max-w-md overflow-auto rounded-md border border-outline-variant bg-surface p-xl shadow-xl" role="dialog">
        <div className="mb-md flex items-center justify-between">
          <h2 className="font-title text-title-lg text-on-surface" id="dialog-title">{title}</h2>
          <button aria-label="Close dialog" className="rounded-full p-sm text-on-surface-variant hover:bg-surface-container" onClick={onClose} type="button"><Icon>close</Icon></button>
        </div>
        {children}
      </section>
    </div>
  );
}
