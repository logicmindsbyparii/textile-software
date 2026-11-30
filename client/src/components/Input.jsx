import React from 'react';
import { AlertCircle } from 'lucide-react';
import MonthBox from './MonthBox';

export default function Input({
  label,
  helper,
  error,
  required = false,
  readOnly = false,
  className = '',
  inputClassName = '',
  id,
  ...rest
}) {
  if (rest.type === 'month') {
    return (
      <MonthBox
        label={label}
        helper={helper}
        error={error}
        required={required}
        disabled={rest.disabled || readOnly}
        value={rest.value ?? ''}
        onChange={rest.onChange}
        min={rest.min}
        max={rest.max}
        placeholder={rest.placeholder}
        className={className}
        id={id}
      />
    );
  }

  const inputId = id || (label ? `inp-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-xs sm:text-sm font-semibold text-text-main flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-danger font-bold" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        id={inputId}
        readOnly={readOnly}
        className={`w-full min-h-[36px] px-3 py-1.5 rounded border text-sm font-medium text-text-main placeholder:text-text-muted/70 ${
          readOnly
            ? 'bg-bg border-border cursor-default font-semibold'
            : error
            ? 'bg-surface border-danger shadow-xs'
            : 'bg-surface border-border shadow-xs hover:border-border-strong'
        } ${inputClassName}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-semibold text-danger flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p className="text-xs font-medium text-text-muted">{helper}</p>
      ) : null}
    </div>
  );
}
