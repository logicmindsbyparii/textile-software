import React from 'react';
import { AlertCircle } from 'lucide-react';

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
  const inputId = id || (label ? `inp-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-base font-bold text-text-main flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-danger font-extrabold" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        id={inputId}
        readOnly={readOnly}
        className={`w-full min-h-[44px] px-4 py-2.5 rounded border-2 text-base font-semibold text-text-main placeholder:text-text-muted transition-colors ${
          readOnly
            ? 'bg-bg border-border cursor-default font-bold'
            : error
            ? 'bg-surface border-danger'
            : 'bg-surface border-border focus:border-primary'
        } ${inputClassName}`}
        {...rest}
      />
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
