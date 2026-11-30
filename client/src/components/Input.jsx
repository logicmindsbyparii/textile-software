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
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-xs sm:text-sm font-bold text-text-main flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-danger font-extrabold" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        id={inputId}
        readOnly={readOnly}
        className={`w-full min-h-[36px] px-3 py-1.5 rounded border text-sm font-semibold text-text-main placeholder:text-text-muted transition-colors ${
          readOnly
            ? 'bg-bg border-border cursor-default font-bold'
            : error
            ? 'bg-surface border-danger'
            : 'bg-surface border-border focus:border-primary'
        } ${inputClassName}`}
        {...rest}
      />
      {error ? (
        <p className="text-xs font-bold text-danger flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p className="text-xs font-medium text-text-muted">{helper}</p>
      ) : null}
    </div>
  );
}
