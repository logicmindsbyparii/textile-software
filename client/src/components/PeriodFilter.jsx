import React, { useLayoutEffect, useRef } from 'react';
import DateBox from './DateBox';
import useSlidingIndicator from './useSlidingIndicator';
import { playPanelTransition } from '../utils/motion';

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
            className={`min-h-[30px] px-3 rounded-full border text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
              value === p.id
                ? 'bg-primary text-surface border-primary shadow-btn'
                : 'bg-surface text-text-main border-border shadow-xs hover:border-primary/40 hover:text-primary'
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
  const wrapRef = useRef(null);
  const { style: indicatorStyle } = useSlidingIndicator(wrapRef, '[aria-pressed="true"]', [value, options.length]);

  const prevValue = useRef(value);
  useLayoutEffect(() => {
    if (prevValue.current !== value) {
      prevValue.current = value;
      playPanelTransition(wrapRef.current);
    }
  }, [value]);

  return (
    <div ref={wrapRef} className="no-print relative grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {indicatorStyle && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[1] rounded bg-primary weave border border-primary-hover shadow-btn"
          style={indicatorStyle}
        />
      )}
      {options.map((opt) => {
        const active = value === opt.id;
        const Icon = opt.icon;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={active}
            className={`min-h-[42px] px-3 py-2 rounded border text-left flex items-center cursor-pointer transition-[background-color,border-color,color,box-shadow] duration-300 ${
              active
                ? `text-surface ${indicatorStyle ? 'bg-surface border-border' : 'bg-primary border-primary-hover'}`
                : 'bg-surface text-text-main border-border shadow-xs hover:border-primary/40'
            }`}
          >
            <span className="relative z-[2] flex items-center gap-2.5">
              {Icon && (
                <Icon
                  className={`w-5 h-5 flex-shrink-0 transition-colors duration-300 ${active ? 'text-zari' : 'text-primary'}`}
                />
              )}
              <span>
                <span className="block text-sm sm:text-base font-bold">{opt.label}</span>
                {opt.sub && (
                  <span
                    className={`block text-xs font-medium transition-colors duration-300 ${
                      active ? 'text-white/70' : 'text-text-muted'
                    }`}
                  >
                    {opt.sub}
                  </span>
                )}
              </span>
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
      ? 'bg-danger/10 text-danger ring-danger/20'
      : tone === 'accent'
      ? 'bg-accent/10 text-accent ring-accent/20'
      : tone === 'info'
      ? 'bg-info/10 text-info ring-info/20'
      : 'bg-success/10 text-success ring-success/20';
  return (
    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ring-1 ring-inset whitespace-nowrap ${cls}`}>
      {text}
    </span>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="p-3 rounded border border-danger/30 bg-danger/5 text-danger text-sm font-semibold"
    >
      {message}
    </div>
  );
}
