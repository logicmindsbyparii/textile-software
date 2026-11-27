import React from 'react';

export default function Tabs({ tabs = [], activeTab, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`no-print flex flex-wrap gap-2 bg-surface p-1.5 rounded-card border border-border shadow-soft ${className}`}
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
            className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-3 sm:px-4 py-2 rounded text-base font-bold transition-colors cursor-pointer ${
              isActive
                ? 'bg-primary text-surface'
                : 'bg-bg text-text-main hover:bg-primary-light hover:text-primary'
            }`}
          >
            {Icon && <Icon className="w-5 h-5 flex-shrink-0 stroke-[2.3]" />}
            <span>{tab.label}</span>
            {tab.badge !== undefined && tab.badge !== null && (
              <span
                className={`px-2.5 py-0.5 rounded text-sm font-extrabold ${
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
