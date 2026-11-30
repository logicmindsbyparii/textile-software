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
      className={`group w-full min-h-[68px] px-4 py-3.5 rounded-card border text-left flex items-center justify-between gap-3 transition-[background-color,border-color,box-shadow,transform] duration-150 active:translate-y-px cursor-pointer ${
        highlighted
          ? 'bg-primary weave border-primary-hover text-surface shadow-btn hover:bg-primary-hover'
          : 'bg-surface border-border text-text-main shadow-soft hover:border-primary/35 hover:shadow-card'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        {Icon && (
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 ${
              highlighted ? 'bg-white/10 text-zari ring-1 ring-inset ring-white/15' : 'bg-primary-light text-primary'
            }`}
          >
            <Icon className="w-5 h-5 stroke-[2.2]" />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-base sm:text-[17px] font-bold tracking-[-0.01em] leading-tight">{label}</div>
          {subtext && (
            <div
              className={`text-xs sm:text-sm font-medium mt-0.5 leading-snug ${
                highlighted ? 'text-white/70' : 'text-text-muted'
              }`}
            >
              {subtext}
            </div>
          )}
        </div>
      </div>
      <ArrowRight
        className={`w-5 h-5 flex-shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
          highlighted ? 'text-zari' : 'text-primary/70 group-hover:text-primary'
        }`}
      />
    </button>
  );
}
