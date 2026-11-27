import React from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';

export default function Select({
  label,
  helper,
  error,
  required = false,
  options = [],
  placeholder = 'Select...',
  className = '',
  id,
  ...rest
}) {
  const selectId = id || (label ? `sel-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={selectId} className="text-base font-bold text-text-main flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-danger font-extrabold" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          className={`w-full min-h-[44px] pl-4 pr-11 py-2.5 rounded border-2 bg-surface text-base font-semibold text-text-main appearance-none cursor-pointer transition-colors ${
            error ? 'border-danger' : 'border-border focus:border-primary'
          }`}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => {
            const val = typeof opt === 'string' ? opt : opt.value;
            const text = typeof opt === 'string' ? opt : opt.label;
            return (
              <option key={val} value={val}>
                {text}
              </option>
            );
          })}
        </select>
        <ChevronDown className="w-5 h-5 text-text-muted pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
      </div>
      {error ? (
        <p className="text-sm font-bold text-danger flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p className="text-sm font-medium text-text-muted">{helper}</p>
      ) : null}
    </div>
  );
}
