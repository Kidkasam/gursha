import React from 'react';

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  showCloseButton = true,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-2xl bg-white text-gray-900 shadow-2xl overflow-hidden border border-gray-100">
        {title && (
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 bg-gray-50/50">
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            {showCloseButton && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-gray-100 transition focus:outline-none"
              >
                ✕
              </button>
            )}
          </div>
        )}
        <div className="px-6 py-5 text-gray-800">{children}</div>
        {footer && <div className="border-t bg-gray-50 px-6 py-3">{footer}</div>}
      </div>
    </div>
  );
}
