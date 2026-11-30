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
        <div className="px-3.5 py-2.5 sm:px-4 border-b border-border/80 flex flex-wrap items-center justify-between gap-2">
          <div>
            {title && (
              <h2 className="text-base sm:text-lg font-bold text-text-main leading-snug">{title}</h2>
            )}
            {subtitle && (
              <p className="text-xs font-medium text-text-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          {rightAction && <div className="flex items-center gap-2">{rightAction}</div>}
        </div>
      )}
      <div className={`p-3 sm:p-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}
