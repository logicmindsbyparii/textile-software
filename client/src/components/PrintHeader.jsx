import React from 'react';

export default function PrintHeader({ title, subtitle }) {
  return (
    <div className="print-only border-b-2 border-primary pb-4 mb-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-primary">
            TanaBana - Loom Factory Manager
          </h1>
          {title && <p className="text-xl font-bold text-text-main mt-1">{title}</p>}
          {subtitle && <p className="text-sm font-medium text-text-muted mt-0.5">{subtitle}</p>}
        </div>
        <div className="text-right text-sm font-semibold text-text-muted">
          <div>Printed on:</div>
          <div>{new Date().toLocaleDateString('en-IN')}</div>
        </div>
      </div>
    </div>
  );
}
