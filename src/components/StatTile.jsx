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
  onClick,
}) {
  const styles = TONE_MAP[tone] || TONE_MAP.default;

  return (
    <div
      onClick={onClick}
      className={`bg-surface border-2 ${styles.border} rounded-card shadow-soft p-4 flex items-start justify-between gap-3 ${
        onClick ? 'cursor-pointer hover:bg-bg transition-colors' : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-text-muted">{label}</p>
        <p className={`text-xl sm:text-2xl font-extrabold mt-1 break-words leading-tight ${styles.value}`}>
          {value}
        </p>
        {badgeText && (
          <span className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded text-sm font-extrabold border ${styles.border} ${styles.value}`}>
            {Icon && <Icon className="w-4 h-4" />}
            <span>{badgeText}</span>
          </span>
        )}
        {subtext && !badgeText && (
          <p className="text-sm font-semibold text-text-muted mt-1">{subtext}</p>
        )}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded flex items-center justify-center flex-shrink-0 ${styles.iconBox}`}
        >
          <Icon className="w-5 h-5 stroke-[2.3]" />
        </div>
      )}
    </div>
  );
}
