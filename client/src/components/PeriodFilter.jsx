import React from 'react';
import DateBox from './DateBox';

export const DEFAULT_PERIODS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'range', label: 'Date Range' },
];

// Big period buttons (All / Today / Week / Month / Range) with optional From-To dates
export default function PeriodFilter({
  value,
  onChange,
  options = DEFAULT_PERIODS,
  fromDate,
  toDate,
  onFromChange,
  onToChange,
}) {
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {options.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(p.id)}
            aria-pressed={value === p.id}
            className={`min-h-[30px] px-2.5 rounded border text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
              value === p.id
                ? 'bg-primary text-surface border-primary'
                : 'bg-surface text-text-main border-border hover:border-primary'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {value === 'range' && onFromChange && onToChange && (
        <>
          <DateBox label="From Date" value={fromDate} onChange={(e) => onFromChange(e.target.value)} />
          <DateBox label="To Date" value={toDate} onChange={(e) => onToChange(e.target.value)} />
        </>
      )}
    </>
  );
}

// Two (or more) big switch buttons, e.g. "Cloth (Meter) | Saree (Pieces)"
export function BigSwitch({ options, value, onChange }) {
  return (
    <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {options.map((opt) => {
        const active = value === opt.id;
        const Icon = opt.icon;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`min-h-[42px] px-3 py-2 rounded border-2 text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
              active
                ? 'bg-primary text-surface border-primary'
                : 'bg-surface text-text-main border-border hover:border-primary'
            }`}
          >
            {Icon && <Icon className="w-5 h-5 flex-shrink-0" />}
            <span>
              <span className="block text-sm sm:text-base font-extrabold">{opt.label}</span>
              {opt.sub && (
                <span className={`block text-xs font-semibold ${active ? 'text-surface' : 'text-text-muted'}`}>
                  {opt.sub}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function StatusBadge({ text, tone = 'success' }) {
  const cls =
    tone === 'danger'
      ? 'border-danger text-danger'
      : tone === 'accent'
      ? 'border-accent text-accent'
      : tone === 'info'
      ? 'border-info text-info'
      : 'border-success text-success';
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-extrabold border bg-bg whitespace-nowrap ${cls}`}>
      {text}
    </span>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="p-3 rounded border border-danger bg-bg text-danger text-sm font-bold"
    >
      {message}
    </div>
  );
}
