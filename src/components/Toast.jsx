import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isDanger = toast.type === 'danger';
  const isWarning = toast.type === 'warning';
  const isInfo = toast.type === 'info';

  const colorClass = isDanger
    ? 'bg-danger border-danger text-surface'
    : isWarning
    ? 'bg-accent border-accent text-surface'
    : isInfo
    ? 'bg-info border-info text-surface'
    : 'bg-success border-success text-surface';

  const Icon = isDanger || isWarning ? AlertCircle : isInfo ? Info : CheckCircle2;

  return (
    <div className="no-print fixed top-4 right-4 left-4 sm:left-auto sm:max-w-md z-50">
      <div
        role="alert"
        className={`flex items-center justify-between gap-3 px-5 py-4 rounded-card border-2 shadow-card ${colorClass}`}
      >
        <div className="flex items-center gap-3">
          <Icon className="w-7 h-7 flex-shrink-0 stroke-[2.5]" />
          <p className="text-base font-bold leading-snug">{toast.message}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message"
            className="p-1.5 rounded hover:opacity-80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
