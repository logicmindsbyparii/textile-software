import React from 'react';

export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`no-print flex flex-wrap gap-1.5 bg-surface p-1 rounded-card border border-border shadow-soft ${className}`}
    >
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
            className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 sm:px-3 py-1 rounded text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              isActive
                ? 'bg-primary text-surface'
                : 'bg-bg text-text-main hover:bg-primary-light hover:text-primary'
            }`}
          >
            {Icon && <Icon className="w-4 h-4 flex-shrink-0 stroke-[2.2]" />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span
                className={`px-2 py-0.5 rounded text-xs font-extrabold ${
                  isActive ? 'bg-surface text-primary' : 'bg-surface text-text-main border border-border'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
