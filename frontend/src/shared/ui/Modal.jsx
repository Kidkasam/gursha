import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Portal modal with transitions.dev 06-modal asymmetric scale open (250ms) / close (150ms).
 */
export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  showCloseButton = true,
  maxWidth = 'max-w-lg',
}) {
  const [rendered, setRendered] = useState(isOpen);
  const [phase, setPhase] = useState(isOpen ? 'is-open' : '');

  useEffect(() => {
    if (isOpen) {
      setRendered(true);
      const raf = requestAnimationFrame(() => {
        setPhase('is-open');
      });
      return () => cancelAnimationFrame(raf);
    }

    if (rendered) {
      setPhase('is-closing');
      const closeMs =
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--modal-close-dur')) ||
        150;
      const timer = setTimeout(() => {
        setPhase('');
        setRendered(false);
      }, closeMs);
      return () => clearTimeout(timer);
    }
  }, [isOpen, rendered]);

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

  if (!rendered) return null;

  const modalMarkup = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
      className={`t-modal-backdrop ${phase} fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-[#09090b]/85 backdrop-blur-md`}
    >
      <div
        className="fixed inset-0 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`t-modal ${phase} relative w-full ${maxWidth} rounded-xl bg-[#111113] text-zinc-100 shadow-2xl overflow-hidden border border-white/[0.09] z-10 my-auto`}
      >
        {title && (
          <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4 bg-[#09090b]/90">
            <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors focus:outline-none"
              >
                ✕
              </button>
            )}
          </div>
        )}
        <div className="px-6 py-5 text-zinc-200">{children}</div>
        {footer && (
          <div className="border-t border-white/[0.07] bg-[#09090b]/90 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return modalMarkup;
  }

  return createPortal(modalMarkup, document.body);
}
