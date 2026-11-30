import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatDateDisplay, getLongDateInfo, getTodayString, parseLocalDate } from '../utils/dateUtils';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const toIsoDate = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const buildCalendarCells = (viewYear, viewMonth) => {
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(viewYear, viewMonth, 1 - startOffset);

  return Array.from({ length: 42 }, (_, idx) => {
    const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx);
    return {
      iso: toIsoDate(cellDate),
      day: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === viewMonth && cellDate.getFullYear() === viewYear,
    };
  });
};

export default function DateBox({
  label = 'Date',
  value = '',
  onChange,
  min,
  max,
  required = false,
  disabled = false,
  helper,
  error,
  className = '',
}) {
  const todayIso = getTodayString();
  const selectedDate = parseLocalDate(value);
  const info = value ? getLongDateInfo(value) : null;
  const inputId = `date-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [monthView, setMonthView] = useState(false);
  const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0, openUp: false });

  const initialRefDate = selectedDate || parseLocalDate(todayIso) || new Date();
  const [viewYear, setViewYear] = useState(initialRefDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialRefDate.getMonth());

  const cells = useMemo(() => buildCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);

  const isDisabledDate = (iso) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  const emitChange = (nextValue) => {
    onChange?.({ target: { value: nextValue } });
  };

  const openPopover = () => {
    if (disabled) return;
    const anchor = parseLocalDate(value) || parseLocalDate(todayIso) || new Date();
    setViewYear(anchor.getFullYear());
    setViewMonth(anchor.getMonth());
    setMonthView(false);

    if (triggerRef.current && typeof window !== 'undefined') {
      const rect = triggerRef.current.getBoundingClientRect();
      const popWidth = 296;
      const popHeight = 344;
      const openUp = rect.bottom + popHeight > window.innerHeight - 12 && rect.top > popHeight + 12;
      const clampedLeft = Math.min(
        Math.max(8, rect.left),
        Math.max(8, window.innerWidth - popWidth - 8)
      );
      setPopoverPos({
        left: Math.round(clampedLeft),
        top: openUp ? undefined : Math.round(rect.bottom + 6),
        bottom: openUp ? Math.round(window.innerHeight - rect.top + 6) : undefined,
        openUp,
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

  const stepMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const prevMonthEndIso = toIsoDate(new Date(viewYear, viewMonth, 0));
  const nextMonthStartIso = toIsoDate(new Date(viewYear, viewMonth + 1, 1));
  const canGoPrev = !min || prevMonthEndIso >= min;
  const canGoNext = !max || nextMonthStartIso <= max;
  const canPickToday = !isDisabledDate(todayIso);

  const handleSelectDay = (iso) => {
    if (isDisabledDate(iso)) return;
    emitChange(iso);
    setOpen(false);
  };

  const handleClear = (e) => {
    e?.stopPropagation();
    emitChange('');
    setOpen(false);
  };

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={inputId} className="text-xs sm:text-sm font-semibold text-text-main flex items-center gap-1">
        <span>{label}</span>
        {required && <span className="text-danger font-bold" aria-hidden="true">*</span>}
      </label>

      <div className="relative">
        <button
          ref={triggerRef}
          id={inputId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? setOpen(false) : openPopover())}
          className={`w-full min-h-[36px] pl-9 pr-8 py-1.5 rounded border bg-surface text-left text-sm font-semibold cursor-pointer shadow-xs transition-all flex items-center justify-between gap-2 disabled:opacity-55 disabled:cursor-not-allowed ${
            open
              ? 'border-primary ring-4 ring-primary/10'
              : error
              ? 'border-danger'
              : 'border-border hover:border-border-strong'
          }`}
        >
          <Calendar
            className={`w-4 h-4 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 transition-colors ${
              open ? 'text-primary' : 'text-primary/85'
            }`}
          />
          <span className={`truncate tabular-nums ${value ? 'text-text-main font-semibold' : 'text-text-muted font-medium'}`}>
            {value ? formatDateDisplay(value) : 'Select date...'}
          </span>
        </button>

        {!required && value && !disabled ? (
          <button
            type="button"
            aria-label={`Clear ${label}`}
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
      ) : (
        <p className="text-xs font-medium text-text-muted">
          {info ? `${info.dayName}, ${info.short}` : helper || 'Pick a date'}
          {helper && info ? ` — ${helper}` : ''}
        </p>
      )}

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div className="no-print fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={`Choose ${label}`}
              style={{ top: popoverPos.top, bottom: popoverPos.bottom, left: popoverPos.left }}
              className="no-print fixed z-[70] w-[296px] max-w-[calc(100vw-16px)] rounded-card border border-border bg-surface shadow-lift overflow-hidden animate-pop-in"
            >
              {/* Loom Teal Header */}
              <div className="bg-loom weave px-3.5 py-2.5 text-surface flex items-center justify-between gap-2 border-b border-zari/25">
                <button
                  type="button"
                  onClick={() => setMonthView((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2 py-1 -ml-1 rounded text-sm font-display font-bold tracking-[-0.01em] text-surface hover:bg-surface/10 transition-colors cursor-pointer"
                >
                  <span>{FULL_MONTHS[viewMonth]}</span>
                  <span className="text-zari">{viewYear}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-zari/90 transition-transform ${monthView ? 'rotate-180' : ''}`} />
                </button>

                {!monthView && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous month"
                      disabled={!canGoPrev}
                      onClick={() => stepMonth(-1)}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center text-surface/90 hover:bg-surface/15 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next month"
                      disabled={!canGoNext}
                      onClick={() => stepMonth(1)}
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center text-surface/90 hover:bg-surface/15 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {monthView ? (
                <div className="p-3 space-y-3">
                  <div className="flex items-center justify-between bg-bg border border-border rounded px-2 py-1.5">
                    <button
                      type="button"
                      aria-label="Previous year"
                      onClick={() => setViewYear((y) => y - 1)}
                      className="w-7 h-7 rounded inline-flex items-center justify-center text-text-main hover:bg-surface hover:text-primary transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-display text-sm font-bold text-primary tabular-nums">{viewYear}</span>
                    <button
                      type="button"
                      aria-label="Next year"
                      onClick={() => setViewYear((y) => y + 1)}
                      className="w-7 h-7 rounded inline-flex items-center justify-center text-text-main hover:bg-surface hover:text-primary transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS.map((mName, mIdx) => {
                      const active = mIdx === viewMonth;
                      return (
                        <button
                          key={mName}
                          type="button"
                          onClick={() => {
                            setViewMonth(mIdx);
                            setMonthView(false);
                          }}
                          className={`py-2 rounded text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-primary text-surface shadow-btn'
                              : 'bg-bg text-text-main hover:bg-primary-light hover:text-primary'
                          }`}
                        >
                          {mName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-2.5">
                  <div className="grid grid-cols-7 mb-1">
                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className="h-7 flex items-center justify-center text-[11px] font-bold uppercase tracking-wider text-text-muted"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-0.5">
                    {cells.map((cell) => {
                      const isSelected = cell.iso === value;
                      const isToday = cell.iso === todayIso;
                      const isCellDisabled = isDisabledDate(cell.iso);

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isCellDisabled}
                          onClick={() => handleSelectDay(cell.iso)}
                          aria-label={formatDateDisplay(cell.iso)}
                          aria-pressed={isSelected}
                          className={`relative h-8 w-full rounded-lg text-xs tabular-nums flex items-center justify-center transition-all ${
                            isCellDisabled
                              ? 'text-text-muted/30 cursor-not-allowed'
                              : isSelected
                              ? 'bg-primary text-surface font-bold shadow-btn cursor-pointer'
                              : isToday
                              ? 'bg-primary-light/80 text-primary font-bold border border-zari cursor-pointer hover:bg-primary hover:text-surface'
                              : cell.inCurrentMonth
                              ? 'text-text-main font-semibold hover:bg-primary-light hover:text-primary cursor-pointer'
                              : 'text-text-muted/45 font-medium hover:bg-bg hover:text-text-main cursor-pointer'
                          }`}
                        >
                          <span>{cell.day}</span>
                          {isToday && !isSelected && (
                            <span className="absolute bottom-1 w-1 h-1 rounded-full bg-zari" />
                          )}
                        </button>
                      );
                    })}
                  </div>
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
                    {info ? info.short : 'Select a date'}
                  </span>
                )}

                <button
                  type="button"
                  disabled={!canPickToday}
                  onClick={() => handleSelectDay(todayIso)}
                  className="px-2.5 py-1 rounded bg-primary-light text-primary hover:bg-primary hover:text-surface text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Today
                </button>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
