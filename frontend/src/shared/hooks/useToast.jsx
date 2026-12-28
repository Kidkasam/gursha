import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import Toast from '../ui/Toast';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const timersRef = useRef({ hide: null, unmount: null });

  const hideToast = useCallback(() => {
    setIsOpen(false);
    const closeMs =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--toast-close')) ||
      250;
    if (timersRef.current.unmount) clearTimeout(timersRef.current.unmount);
    timersRef.current.unmount = setTimeout(() => {
      setToast(null);
    }, closeMs);
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4000) => {
      if (timersRef.current.hide) clearTimeout(timersRef.current.hide);
      if (timersRef.current.unmount) clearTimeout(timersRef.current.unmount);

      setToast({ message, type });
      requestAnimationFrame(() => setIsOpen(true));

      timersRef.current.hide = setTimeout(() => {
        hideToast();
      }, duration);
    },
    [hideToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          open={isOpen}
          onClose={hideToast}
        />
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    return {
      showToast: (msg, type) => {
        if (import.meta.env?.DEV) {
          console.log(`[Toast ${type}]: ${msg}`);
        }
      },
      hideToast: () => {},
    };
  }
  return context;
}
