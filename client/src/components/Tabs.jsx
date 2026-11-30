import React, { useLayoutEffect, useRef } from 'react';
import { playPanelTransition } from '../utils/motion';
import useSlidingIndicator from './useSlidingIndicator';

export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  const listRef = useRef(null);
  const { style: indicatorStyle } = useSlidingIndicator(listRef, '[aria-selected="true"]', [activeTab, tabs]);

  // Animate the panel below whenever the active tab changes (not on first render)
  const prevTab = useRef(activeTab);
  useLayoutEffect(() => {
    if (prevTab.current !== activeTab) {
      prevTab.current = activeTab;
      playPanelTransition(listRef.current);
    }
  }, [activeTab]);

  return (
    <div
      ref={listRef}
      role="tablist"
      className={`no-print relative flex flex-wrap gap-1 bg-surface p-1 rounded-card border border-border shadow-soft ${className}`}
    >
      {indicatorStyle && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[1] rounded bg-primary shadow-btn"
          style={indicatorStyle}
        />
      )}
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center justify-center min-h-[34px] px-2.5 sm:px-3 py-1 rounded text-xs sm:text-sm font-bold transition-colors duration-300 cursor-pointer ${
              isActive
                ? `text-surface ${indicatorStyle ? '' : 'bg-primary'}`
                : 'text-text-muted hover:bg-bg hover:text-text-main'
            }`}
          >
            <span className="relative z-[2] inline-flex items-center gap-1.5">
              {Icon && (
                <Icon
                  className={`w-4 h-4 flex-shrink-0 stroke-[2.2] transition-colors duration-300 ${
                    isActive ? 'text-zari' : ''
                  }`}
                />
              )}
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge !== null && (
                <span
                  className={`min-w-[22px] px-1.5 py-px rounded-full text-xs font-bold tabular-nums transition-colors duration-300 ${
                    isActive ? 'bg-white/15 text-surface border border-transparent' : 'bg-bg text-text-muted border border-border'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
