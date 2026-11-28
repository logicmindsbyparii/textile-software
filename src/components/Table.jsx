import React from 'react';
import { Inbox, PlusCircle } from 'lucide-react';
import Button from './Button';

export default function Table({
  columns = [],
  data = [],
  emptyMessage = 'No entries found yet.',
  emptyActionLabel,
  onEmptyAction,
  footerRow = null,
  rowClassName,
}) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-surface border-2 border-dashed border-border rounded-card py-8 px-4 text-center flex flex-col items-center justify-center gap-2.5">
        <div className="w-12 h-12 rounded-full bg-bg border border-border flex items-center justify-center text-text-muted">
          <Inbox className="w-6 h-6" />
        </div>
        <p className="text-base font-bold text-text-main">{emptyMessage}</p>
        {emptyActionLabel && onEmptyAction && (
          <Button icon={PlusCircle} onClick={onEmptyAction} className="mt-1">
            {emptyActionLabel}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-card border border-border bg-surface">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-table-header border-b-2 border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-2.5 py-2 text-xs font-extrabold text-text-main whitespace-nowrap ${
                  col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                }`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((row, idx) => (
            <tr
              key={row.id || idx}
              className={`hover:bg-bg transition-colors ${
                typeof rowClassName === 'function' ? rowClassName(row) : ''
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-2.5 py-1.5 text-sm font-medium text-text-main align-middle ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {typeof col.render === 'function' ? col.render(row) : row[col.key] ?? '-'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footerRow && (
          <tfoot className="bg-table-header border-t-2 border-border font-extrabold text-sm text-text-main">
            {footerRow}
          </tfoot>
        )}
      </table>
    </div>
  );
}
