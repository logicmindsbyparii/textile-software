import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-2xl',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-text-main/50"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} bg-surface border-2 border-border rounded-card shadow-card max-h-[90vh] flex flex-col`}
      >
        <div className="px-3.5 py-2.5 sm:px-5 border-b border-border flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-text-main">{title}</h3>
            {subtitle && <p className="text-xs font-medium text-text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded border border-border bg-bg text-text-main hover:border-danger hover:text-danger transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3.5 sm:p-4 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
