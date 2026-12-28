import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

let openModalCount = 0;
let savedBodyOverflow = '';

export function resetModalScrollLockForTests() {
  openModalCount = 0;
  savedBodyOverflow = '';
  if (typeof document !== 'undefined') {
    document.body.style.overflow = '';
  }
}

export function acquireModalScrollLock() {
  if (typeof document === 'undefined') return () => {};
  if (openModalCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openModalCount += 1;

  let released = false;
  return () => {
    if (released) return;
    released = true;
    openModalCount = Math.max(0, openModalCount - 1);
    if (openModalCount === 0 && typeof document !== 'undefined') {
      document.body.style.overflow = savedBodyOverflow || '';
    }
  };
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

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
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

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
    if (!isOpen || typeof document === 'undefined') return undefined;

    previousFocusRef.current = document.activeElement;
    const releaseScrollLock = acquireModalScrollLock();

    const focusRaf = requestAnimationFrame(() => {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = container.querySelectorAll(FOCUSABLE_SELECTOR);
      const target = focusables[0] || container;
      if (typeof target?.focus === 'function') {
        target.focus();
      }
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onCloseRef.current) {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const container = dialogRef.current;
        if (!container) return;
        const focusables = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
          (el) => el.offsetParent !== null || el === document.activeElement
        );

        if (focusables.length === 0) {
          e.preventDefault();
          container.focus?.();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !container.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !container.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(focusRaf);
      releaseScrollLock();
      window.removeEventListener('keydown', handleKeyDown);
      const prev = previousFocusRef.current;
      if (prev && prev.isConnected !== false && typeof prev.focus === 'function') {
        prev.focus();
      }
    };
  }, [isOpen]);

  if (!rendered) return null;

  const hasCloseControl = Boolean(showCloseButton && onClose);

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
        ref={dialogRef}
        tabIndex={-1}
        className={`t-modal ${phase} relative w-full ${maxWidth} rounded-xl bg-[#111113] text-zinc-100 shadow-2xl overflow-hidden border border-white/[0.09] z-10 my-auto focus:outline-none`}
      >
        {(title || hasCloseControl) && (
          <div
            className={`flex items-center ${title ? 'justify-between border-b border-white/[0.07] bg-[#09090b]/90 py-4' : 'justify-end pt-4 pb-0'} px-6`}
          >
            {title && (
              <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
            )}
            {hasCloseControl && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70"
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
