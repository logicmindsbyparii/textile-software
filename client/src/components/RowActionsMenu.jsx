import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Button from './Button';

const ITEM_STYLES = {
  default: { text: 'text-text-main hover:bg-primary-light/60', icon: 'text-primary' },
  success: { text: 'text-success hover:bg-bg', icon: 'text-success' },
  accent: { text: 'text-accent hover:bg-bg', icon: 'text-accent' },
  danger: { text: 'text-danger hover:bg-danger/10', icon: 'text-danger' },
};

/**
 * Single "Actions" button with a viewport-anchored dropdown menu for table rows.
 * Renders fixed to avoid clipping inside horizontally scrollable tables.
 */
export default function RowActionsMenu({ items = [], ariaLabel = 'Row actions', className = '' }) {
  const visibleItems = items.filter(Boolean);
  const [menuPos, setMenuPos] = useState(null);

  useEffect(() => {
    if (!menuPos) return undefined;
    const close = () => setMenuPos(null);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [menuPos]);

  if (visibleItems.length === 0) {
    return <span className="text-xs font-medium text-text-muted">-</span>;
  }

  const toggleMenu = (buttonEl) => {
    if (menuPos) {
      setMenuPos(null);
      return;
    }
    const rect = buttonEl.getBoundingClientRect();
    const estimatedHeight = visibleItems.length * 36 + 18;
    const openUpward = rect.bottom + estimatedHeight > window.innerHeight - 12 && rect.top > estimatedHeight + 12;
    const right = Math.max(8, window.innerWidth - rect.right);
    setMenuPos({
      right,
      top: openUpward ? undefined : Math.round(rect.bottom + 4),
      bottom: openUpward ? Math.round(window.innerHeight - rect.top + 4) : undefined,
    });
  };

  const isOpen = Boolean(menuPos);

  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      <Button
        size="sm"
        variant={isOpen ? 'primary' : 'secondary'}
        rightIcon={ChevronDown}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={(e) => toggleMenu(e.currentTarget)}
      >
        Actions
      </Button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenuPos(null)} />
          <div
            role="menu"
            aria-label={ariaLabel}
            style={{ top: menuPos.top, bottom: menuPos.bottom, right: menuPos.right }}
            className="fixed z-50 min-w-[9.5rem] rounded-card border border-border bg-surface p-1 shadow-lift animate-pop-in"
          >
            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              const toneStyle = ITEM_STYLES[item.tone] || ITEM_STYLES.default;
              const showDivider = item.dividerBefore || (item.tone === 'danger' && idx > 0);
              return (
                <React.Fragment key={item.label}>
                  {showDivider && <div className="my-1 mx-1 border-t border-border" />}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuPos(null);
                      item.onClick?.();
                    }}
                    className={`flex w-full items-center gap-2 px-2.5 py-1.5 rounded-md text-left text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${toneStyle.text}`}
                  >
                    {Icon && <Icon className={`h-3.5 w-3.5 flex-shrink-0 ${toneStyle.icon}`} />}
                    <span>{item.label}</span>
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
