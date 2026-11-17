import React, { useEffect } from 'react';

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  showCloseButton = true,
  maxWidth = 'max-w-lg',
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && onClose) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div
        className="fixed inset-0 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className={`relative w-full ${maxWidth} rounded-3xl bg-slate-900 text-slate-100 shadow-2xl overflow-hidden border border-slate-800 animate-scale-in z-10 my-auto`}>
        {title && (
          <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-950/70">
            <h3 className="text-base font-bold text-white tracking-tight">{title}</h3>
            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none"
              >
                ✕
              </button>
            )}
          </div>
        )}
        <div className="px-6 py-5 text-slate-200">{children}</div>
        {footer && <div className="border-t border-slate-800 bg-slate-950/70 px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}
