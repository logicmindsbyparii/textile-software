import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, ChevronDown, Search } from 'lucide-react';

export default function Select({
  label,
  helper,
  error,
  required = false,
  disabled = false,
  options = [],
  placeholder = 'Select...',
  className = '',
  id,
  value = '',
  onChange,
}) {
  const selectId = id || (label ? `sel-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 220, maxHeight: 260 });

  const normalizedOptions = useMemo(() => {
    const mapped = (options || []).map((opt) => {
      if (typeof opt === 'string' || typeof opt === 'number') {
        return { value: String(opt), label: String(opt), isPlaceholder: false };
      }
      return {
        value: String(opt?.value ?? ''),
        label: String(opt?.label ?? opt?.value ?? ''),
        isPlaceholder: false,
      };
    });
    if (placeholder) {
      return [{ value: '', label: placeholder, isPlaceholder: true }, ...mapped];
    }
    return mapped;
  }, [options, placeholder]);

  const currentVal = value === undefined || value === null ? '' : String(value);
  const selectedOption = normalizedOptions.find((opt) => opt.value === currentVal) || null;
  const showSearch = normalizedOptions.length >= 8;

  const visibleOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return normalizedOptions;
    return normalizedOptions.filter((opt) => !opt.isPlaceholder && opt.label.toLowerCase().includes(q));
  }, [normalizedOptions, query]);

  const openMenu = () => {
    if (disabled) return;
    setQuery('');
    const currentIdx = normalizedOptions.findIndex((o) => o.value === currentVal);
    setActiveIndex(currentIdx >= 0 ? currentIdx : 0);

    if (triggerRef.current && typeof window !== 'undefined') {
      const rect = triggerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const estimatedListHeight = Math.min(280, normalizedOptions.length * 36 + (showSearch ? 52 : 14));
      const openUp = spaceBelow < Math.min(210, estimatedListHeight) && spaceAbove > spaceBelow;
      const availHeight = Math.max(140, Math.min(280, (openUp ? spaceAbove : spaceBelow) - 8));
      const width = Math.max(rect.width, 180);
      const maxWidth = window.innerWidth - 16;
      const clampedWidth = Math.min(width, maxWidth);
      const clampedLeft = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - clampedWidth - 8));

      setMenuPos({
        left: Math.round(clampedLeft),
        width: Math.round(clampedWidth),
        top: openUp ? undefined : Math.round(rect.bottom + 5),
        bottom: openUp ? Math.round(window.innerHeight - rect.top + 5) : undefined,
        maxHeight: Math.round(availHeight),
      });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    if (showSearch) {
      setTimeout(() => searchInputRef.current?.focus(), 0);
    }
    const close = () => setOpen(false);
    const onGlobalKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    const onScroll = (e) => {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      close();
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onGlobalKeyDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open, showSearch]);

  const chooseOption = (opt) => {
    onChange?.({ target: { value: opt.value } });
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (visibleOptions.length === 0 ? -1 : (prev + 1) % visibleOptions.length));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        visibleOptions.length === 0 ? -1 : (prev - 1 + visibleOptions.length) % visibleOptions.length
      );
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const targetOpt = visibleOptions[activeIndex];
      if (targetOpt) chooseOption(targetOpt);
    }
  };

  const displayText = selectedOption ? selectedOption.label : placeholder || '';
  const isMutedDisplay = !selectedOption || selectedOption.isPlaceholder;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={selectId} className="text-xs sm:text-sm font-semibold text-text-main flex items-center gap-1">
          <span>{label}</span>
          {required && <span className="text-danger font-bold" aria-hidden="true">*</span>}
        </label>
      )}

      <div className="relative">
        <button
          ref={triggerRef}
          id={selectId}
          type="button"
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => (open ? setOpen(false) : openMenu())}
          onKeyDown={handleKeyDown}
          className={`w-full min-h-[36px] pl-3 pr-9 py-1.5 rounded border bg-surface text-left text-sm cursor-pointer shadow-xs transition-all flex items-center justify-between gap-2 disabled:opacity-55 disabled:cursor-not-allowed ${
            open
              ? 'border-primary ring-4 ring-primary/10'
              : error
              ? 'border-danger'
              : 'border-border hover:border-border-strong'
          }`}
        >
          <span className={`truncate ${isMutedDisplay ? 'text-text-muted font-medium' : 'text-text-main font-semibold'}`}>
            {displayText}
          </span>
        </button>

        <ChevronDown
          className={`w-4 h-4 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 transition-transform ${
            open ? 'rotate-180 text-primary' : 'text-text-muted'
          }`}
        />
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
              ref={menuRef}
              role="listbox"
              aria-label={label || 'Options'}
              onKeyDown={handleKeyDown}
              style={{
                top: menuPos.top,
                bottom: menuPos.bottom,
                left: menuPos.left,
                minWidth: menuPos.width,
                maxWidth: 'calc(100vw - 16px)',
              }}
              className="no-print fixed z-[70] rounded-card border border-border bg-surface shadow-lift overflow-hidden animate-pop-in"
            >
              {showSearch && (
                <div className="p-2 border-b border-border/80 bg-table-header">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActiveIndex(0);
                      }}
                      placeholder="Search..."
                      className="w-full min-h-[30px] pl-8 pr-2.5 py-1 rounded border border-border bg-surface text-xs font-medium text-text-main placeholder:text-text-muted focus:border-primary"
                    />
                  </div>
                </div>
              )}

              <div style={{ maxHeight: menuPos.maxHeight }} className="overflow-y-auto p-1.5 space-y-0.5">
                {visibleOptions.length === 0 ? (
                  <div className="px-3 py-2 text-xs font-medium text-text-muted text-center">No matching options</div>
                ) : (
                  visibleOptions.map((opt, idx) => {
                    const isSelected = opt.value === currentVal;
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={`${opt.value}-${idx}`}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => chooseOption(opt)}
                        className={`flex w-full items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-sm transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-primary-light text-primary font-bold'
                            : isActive
                            ? 'bg-bg text-primary font-semibold'
                            : opt.isPlaceholder
                            ? 'text-text-muted font-medium hover:bg-bg hover:text-text-main'
                            : 'text-text-main font-medium hover:bg-bg hover:text-primary'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-primary flex-shrink-0 stroke-[2.5]" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
}
