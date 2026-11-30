import React from 'react';
import { AlertCircle, Calendar } from 'lucide-react';
import { getLongDateInfo } from '../utils/dateUtils';

export default function DateBox({
  label = 'Date',
  value,
  onChange,
  min,
  max,
  required = false,
  helper,
  error,
  className = '',
}) {
  const info = value ? getLongDateInfo(value) : null;
  const inputId = `date-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={inputId} className="text-xs sm:text-sm font-semibold text-text-main flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-danger font-bold" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <Calendar className="w-4 h-4 text-primary pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          id={inputId}
          type="date"
          value={value}
          min={min}
          max={max}
          onChange={onChange}
          className={`w-full min-h-[36px] pl-9 pr-3 py-1.5 rounded border bg-surface text-sm font-semibold text-text-main cursor-pointer shadow-xs ${
            error ? 'border-danger' : 'border-border hover:border-border-strong'
          }`}
        />
      </div>
      {error ? (
        <p className="text-xs font-semibold text-danger flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : (
        <p className="text-xs font-medium text-text-muted">
          {info ? `${info.dayName}, ${info.short}` : helper || 'Pick a date'}
          {helper && info ? ` — ${helper}` : ''}
        </p>
      )}
    </div>
  );
}
