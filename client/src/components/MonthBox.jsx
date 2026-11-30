import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatMonthLabel, getCurrentMonth } from '../utils/dateUtils';

const MONTHS = [
  { short: 'Jan', full: 'January' },
  { short: 'Feb', full: 'February' },
  { short: 'Mar', full: 'March' },
  { short: 'Apr', full: 'April' },
  { short: 'May', full: 'May' },
  { short: 'Jun', full: 'June' },
  { short: 'Jul', full: 'July' },
  { short: 'Aug', full: 'August' },
  { short: 'Sep', full: 'September' },
  { short: 'Oct', full: 'October' },
  { short: 'Nov', full: 'November' },
  { short: 'Dec', full: 'December' },
];

const parseMonthValue = (monthStr) => {
  if (!monthStr || typeof monthStr !== 'string') return null;
  const match = monthStr.match(/^(\d{4})-(\d{2})$/);
  if (!match) return null;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return null;
  return { year, monthIdx };
};

const toMonthValue = (year, monthIdx) => `${year}-${String(monthIdx + 1).padStart(2, '0')}`;

export default function MonthBox({
  label = 'Month',
  value = '',
  onChange,
  min,
  max,
  required = false,
  disabled = false,
  placeholder = 'Select month...',
  helper,
  error,
  className = '',
  id,
}) {
  const reactId = useId();
  const inputId = id || (label ? `month-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${reactId}` : reactId);
  const currentMonth = getCurrentMonth();
  const currentParsed = parseMonthValue(currentMonth) || { year: new Date().getFullYear(), monthIdx: new Date().getMonth() };
  const selectedParsed = parseMonthValue(value);

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [yearMode, setYearMode] = useState(false);
  const [viewYear, setViewYear] = useState((selectedParsed || currentParsed).year);
  const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 });

  const isDisabledMonth = (monthValue) => {
    if (min && monthValue < min) return true;
    if (max && monthValue > max) return true;
    return false;
  };

  const emitChange = (nextValue) => {
    onChange?.({ target: { value: nextValue } });
  };

  const openPopover = () => {
    if (disabled) return;
    const anchor = parseMonthValue(value) || currentParsed;
    setViewYear(anchor.year);
    setYearMode(false);

    if (triggerRef.current && typeof window !== 'undefined') {
      const rect = triggerRef.current.getBoundingClientRect();
      const popWidth = 280;
      const popHeight = 284;
      const openUp = rect.bottom + popHeight > window.innerHeight - 12 && rect.top > popHeight + 12;
      const clampedLeft = Math.min(
        Math.max(8, rect.left),
        Math.max(8, window.innerWidth - popWidth - 8)
      );
      setPopoverPos({
        left: Math.round(clampedLeft),
        top: openUp ? undefined : Math.round(rect.bottom + 6),
        bottom: openUp ? Math.round(window.innerHeight - rect.top + 6) : undefined,
      });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    const onScroll = (e) => {
      if (popoverRef.current && popoverRef.current.contains(e.target)) return;
      close();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const handleSelectMonth = (monthValue) => {
    if (isDisabledMonth(monthValue)) return;
    emitChange(monthValue);
    setOpen(false);
  };

  const handleClear = (e) => {
    e?.stopPropagation();
    emitChange('');
    setOpen(false);
  };

  const yearBlockStart = Math.floor(viewYear / 12) * 12;
  const yearGrid = Array.from({ length: 12 }, (_, idx) => yearBlockStart + idx);
  const canPickCurrent = !isDisabledMonth(currentMonth);

  const minYear = min ? parseMonthValue(min)?.year : null;
  const maxYear = max ? parseMonthValue(max)?.year : null;
  const canGoPrevYear = yearMode ? minYear == null || yearBlockStart - 1 >= minYear : minYear == null || viewYear - 1 >= minYear;
  const canGoNextYear = yearMode ? maxYear == null || yearBlockStart + 12 <= maxYear : maxYear == null || viewYear + 1 <= maxYear;

  const displayLabel = value ? formatMonthLabel(value) : placeholder;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-xs sm:text-sm font-semibold text-text-main flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-danger font-bold" aria-hidden="true">*</span>}
        </label>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? setOpen(false) : openPopover())}
          className={`w-full min-h-[36px] pl-9 pr-8 py-1.5 rounded border bg-surface text-left text-sm cursor-pointer shadow-xs transition-all flex items-center justify-between gap-2 disabled:opacity-55 disabled:cursor-not-allowed ${
            open
              ? 'border-primary ring-4 ring-primary/10'
              : error
              ? 'border-danger'
              : 'border-border hover:border-border-strong'
          }`}
        >
          <CalendarDays
            className={`w-4 h-4 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 transition-colors ${
              open ? 'text-primary' : 'text-primary/85'
            }`}
          />
          <span className={`truncate ${value ? 'text-text-main font-semibold' : 'text-text-muted/80 font-medium'}`}>
            {displayLabel}
          </span>
        </button>

        {!required && value && !disabled ? (
          <button
            type="button"
            aria-label={`Clear ${label || 'month'}`}
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full inline-flex items-center justify-center text-text-muted hover:bg-bg hover:text-danger transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <ChevronDown
            className={`w-4 h-4 text-text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 transition-transform ${
              open ? 'rotate-180 text-primary' : ''
            }`}
          />
        )}
      </div>

      {error ? (
        <p className="text-xs font-semibold text-danger flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p className="text-xs font-medium text-text-muted">{helper}</p>
      ) : null}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div className="no-print fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={`Choose ${label || 'Month'}`}
              style={{ top: popoverPos.top, bottom: popoverPos.bottom, left: popoverPos.left }}
              className="no-print fixed z-[70] w-[280px] max-w-[calc(100vw-16px)] rounded-card border border-border bg-surface shadow-lift overflow-hidden animate-pop-in"
            >
              {/* Loom Teal Header */}
              <div className="bg-loom weave px-3.5 py-2.5 text-surface flex items-center justify-between gap-2 border-b border-zari/25">
                <button
                  type="button"
                  onClick={() => setYearMode((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 -ml-1 rounded text-sm font-display font-bold tracking-[-0.01em] text-surface hover:bg-surface/10 transition-colors cursor-pointer"
                >
                  {yearMode ? (
                    <span className="text-zari tabular-nums">
                      {yearBlockStart} – {yearBlockStart + 11}
                    </span>
                  ) : (
                    <>
                      <span>{selectedParsed && selectedParsed.year === viewYear ? MONTHS[selectedParsed.monthIdx].full : 'Year'}</span>
                      <span className="text-zari tabular-nums">{viewYear}</span>
                    </>
                  )}
                  <ChevronDown className={`w-3.5 h-3.5 text-zari/90 transition-transform ${yearMode ? 'rotate-180' : ''}`} />
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={yearMode ? 'Previous 12 years' : 'Previous year'}
                    disabled={!canGoPrevYear}
                    onClick={() => setViewYear((y) => y - (yearMode ? 12 : 1))}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center text-surface/90 hover:bg-surface/15 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={yearMode ? 'Next 12 years' : 'Next year'}
                    disabled={!canGoNextYear}
                    onClick={() => setViewYear((y) => y + (yearMode ? 12 : 1))}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center text-surface/90 hover:bg-surface/15 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Body */}
              {yearMode ? (
                <div className="p-3 grid grid-cols-3 gap-1.5">
                  {yearGrid.map((yr) => {
                    const isSelectedYear = selectedParsed?.year === yr;
                    const isCurrentYear = currentParsed.year === yr;
                    const isYearDisabled = (minYear != null && yr < minYear) || (maxYear != null && yr > maxYear);

                    return (
                      <button
                        key={yr}
                        type="button"
                        disabled={isYearDisabled}
                        onClick={() => {
                          setViewYear(yr);
                          setYearMode(false);
                        }}
                        className={`relative py-2.5 rounded-lg text-xs tabular-nums transition-all ${
                          isYearDisabled
                            ? 'text-text-muted/35 cursor-not-allowed'
                            : isSelectedYear
                            ? 'bg-primary text-surface font-bold shadow-btn cursor-pointer'
                            : isCurrentYear
                            ? 'bg-primary-light/80 text-primary font-bold border border-zari cursor-pointer hover:bg-primary hover:text-surface'
                            : 'bg-bg/70 text-text-main font-semibold hover:bg-primary-light hover:text-primary cursor-pointer'
                        }`}
                      >
                        {yr}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3 grid grid-cols-3 gap-1.5">
                  {MONTHS.map((mItem, mIdx) => {
                    const monthVal = toMonthValue(viewYear, mIdx);
                    const isSelected = monthVal === value;
                    const isCurrent = monthVal === currentMonth;
                    const isCellDisabled = isDisabledMonth(monthVal);

                    return (
                      <button
                        key={mItem.short}
                        type="button"
                        disabled={isCellDisabled}
                        onClick={() => handleSelectMonth(monthVal)}
                        aria-label={`${mItem.full} ${viewYear}`}
                        aria-pressed={isSelected}
                        className={`relative py-2.5 rounded-lg text-xs transition-all flex items-center justify-center ${
                          isCellDisabled
                            ? 'text-text-muted/35 cursor-not-allowed'
                            : isSelected
                            ? 'bg-primary text-surface font-bold shadow-btn cursor-pointer'
                            : isCurrent
                            ? 'bg-primary-light/80 text-primary font-bold border border-zari cursor-pointer hover:bg-primary hover:text-surface'
                            : 'bg-bg/70 text-text-main font-semibold hover:bg-primary-light hover:text-primary cursor-pointer'
                        }`}
                      >
                        <span>{mItem.short}</span>
                        {isCurrent && !isSelected && (
                          <span className="absolute bottom-1 w-1 h-1 rounded-full bg-zari" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Footer */}
              <div className="bg-table-header border-t border-border/80 px-3 py-2 flex items-center justify-between gap-2">
                {!required ? (
                  <button
                    type="button"
                    disabled={!value}
                    onClick={handleClear}
                    className="text-xs font-semibold text-text-muted hover:text-danger disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                ) : (
                  <span className="text-[11px] font-medium text-text-muted truncate">
                    {value ? formatMonthLabel(value) : 'Pick a month'}
                  </span>
                )}

                <button
                  type="button"
                  disabled={!canPickCurrent}
                  onClick={() => handleSelectMonth(currentMonth)}
                  className="px-2.5 py-1 rounded bg-primary-light text-primary hover:bg-primary hover:text-surface text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  This month
                </button>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
