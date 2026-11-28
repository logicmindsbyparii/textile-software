import React from 'react';

const TONE_MAP = {
  default: {
    border: 'border-border',
    iconBox: 'bg-primary-light text-primary',
    value: 'text-text-main',
  },
  primary: {
    border: 'border-primary',
    iconBox: 'bg-primary text-surface',
    value: 'text-primary',
  },
  success: {
    border: 'border-success',
    iconBox: 'bg-success text-surface',
    value: 'text-success',
  },
  accent: {
    border: 'border-accent',
    iconBox: 'bg-accent text-surface',
    value: 'text-accent',
  },
  danger: {
    border: 'border-danger',
    iconBox: 'bg-danger text-surface',
    value: 'text-danger',
  },
  info: {
    border: 'border-info',
    iconBox: 'bg-info text-surface',
    value: 'text-info',
  },
};

export default function StatTile({
  label,
  value,
  subtext,
  icon: Icon,
  tone = 'default',
  badgeText,
  className = '',
  onClick,
}) {
  const styles = TONE_MAP[tone] || TONE_MAP.default;

  return (
    <div
      onClick={onClick}
      className={`bg-surface border-2 ${styles.border} rounded-card shadow-soft px-3.5 py-2.5 flex items-start justify-between gap-2.5 ${
        onClick ? 'cursor-pointer hover:bg-bg transition-colors' : ''
      } ${className}`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-text-muted leading-tight">{label}</p>
        <p className={`text-lg sm:text-xl font-extrabold mt-0.5 break-words leading-tight ${styles.value}`}>
          {value}
        </p>
        {badgeText && (
          <span className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded text-xs font-extrabold border ${styles.border} ${styles.value}`}>
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{badgeText}</span>
          </span>
        )}
        {subtext && !badgeText && (
          <p className="text-xs font-semibold text-text-muted mt-1 leading-snug">{subtext}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 ${styles.iconBox}`}
        >
          <Icon className="w-4 h-4 stroke-[2.3]" />
        </div>
      )}
    </div>
  );
}
