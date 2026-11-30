import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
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

  // Rendered at <body> level so page animations / spacing never shift the overlay
  return createPortal(
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-loom-deep/50 backdrop-blur-[3px] animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${maxWidth} bg-surface border border-border rounded-sheet shadow-lift max-h-[90vh] flex flex-col animate-pop-in`}
      >
        <div className="px-3.5 py-3 sm:px-5 border-b border-border/80 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold tracking-[-0.015em] text-text-main">{title}</h3>
            {subtitle && <p className="text-xs font-medium text-text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-full text-text-muted hover:bg-bg hover:text-text-main transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3.5 sm:p-5 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body
  );
}
