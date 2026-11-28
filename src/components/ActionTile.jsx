import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function ActionTile({
  label,
  subtext,
  icon: Icon,
  onClick,
  highlighted = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-card border-2 text-left flex items-center justify-between gap-2.5 shadow-soft transition-colors cursor-pointer ${
        highlighted
          ? 'bg-primary border-primary text-surface hover:bg-primary-hover hover:border-primary-hover'
          : 'bg-surface border-border text-text-main hover:border-primary hover:bg-primary-light'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {Icon && (
          <div
            className={`w-9 h-9 rounded flex items-center justify-center flex-shrink-0 ${
              highlighted ? 'bg-surface text-primary' : 'bg-primary-light text-primary'
            }`}
          >
            <Icon className="w-5 h-5 stroke-[2.2]" />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-[15px] font-extrabold leading-tight">{label}</div>
          {subtext && (
            <div
              className={`text-xs font-medium mt-0.5 leading-snug ${
                highlighted ? 'text-surface' : 'text-text-muted'
              }`}
            >
              {subtext}
            </div>
          )}
        </div>
      </div>
      <ArrowRight
        className={`w-5 h-5 flex-shrink-0 ${highlighted ? 'text-surface' : 'text-primary'}`}
      />
    </button>
  );
}
