import React from 'react';

export default function Card({
  title,
  subtitle,
  rightAction,
  children,
  className = '',
  bodyClassName = '',
}) {
  return (
    <section
      className={`bg-surface border border-border rounded-card shadow-soft ${className}`}
    >
      {(title || subtitle || rightAction) && (
        <div className="px-4 py-3 sm:px-5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div>
            {title && (
              <h2 className="text-xl font-bold text-text-main leading-snug">{title}</h2>
            )}
            {subtitle && (
              <p className="text-sm font-medium text-text-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          {rightAction && <div className="flex items-center gap-2">{rightAction}</div>}
        </div>
      )}
      <div className={`p-4 sm:p-5 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
