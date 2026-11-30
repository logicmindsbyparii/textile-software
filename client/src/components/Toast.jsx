import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const TONES = {
  danger: { bar: 'border-l-danger', chip: 'bg-danger/10 text-danger' },
  warning: { bar: 'border-l-accent', chip: 'bg-accent/10 text-accent' },
  info: { bar: 'border-l-info', chip: 'bg-info/10 text-info' },
  success: { bar: 'border-l-success', chip: 'bg-success/10 text-success' },
};

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isDanger = toast.type === 'danger';
  const isWarning = toast.type === 'warning';
  const isInfo = toast.type === 'info';

  const tone = isDanger ? TONES.danger : isWarning ? TONES.warning : isInfo ? TONES.info : TONES.success;
  const Icon = isDanger || isWarning ? AlertCircle : isInfo ? Info : CheckCircle2;

  return (
    <div className="no-print fixed top-4 right-4 left-4 sm:left-auto sm:max-w-md z-50">
      <div
        key={toast.message}
        role="alert"
        className={`flex items-center justify-between gap-3 pl-3.5 pr-2.5 py-3 rounded-card bg-surface border border-border border-l-4 shadow-lift animate-slide-down ${tone.bar}`}
      >
        <div className="flex items-center gap-3">
          <span className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${tone.chip}`}>
            <Icon className="w-5 h-5 stroke-[2.4]" />
          </span>
          <p className="text-base font-semibold text-text-main leading-snug">{toast.message}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close message"
            className="p-1.5 rounded-full text-text-muted hover:bg-bg hover:text-text-main transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
