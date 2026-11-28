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
  size = 'md',
  badgeText,
  className = '',
  onClick,
}) {
  const styles = TONE_MAP[tone] || TONE_MAP.default;
  const isLg = size === 'lg';

  return (
    <div
      onClick={onClick}
      className={`bg-surface border-2 ${styles.border} rounded-card shadow-soft ${
        isLg ? 'min-h-[112px] px-4 py-3.5 gap-3' : 'px-3.5 py-2.5 gap-2.5'
      } flex items-start justify-between ${
        onClick ? 'cursor-pointer hover:bg-bg transition-colors' : ''
      } ${className}`}
    >
      <div className="min-w-0 flex-1">
        <p className={`${isLg ? 'text-sm' : 'text-xs'} font-bold text-text-muted leading-tight`}>{label}</p>
        <p
          className={`${
            isLg ? 'text-2xl sm:text-[26px] mt-1' : 'text-lg sm:text-xl mt-0.5'
          } font-extrabold break-words leading-tight ${styles.value}`}
        >
          {value}
        </p>
        {badgeText && (
          <span
            className={`inline-flex items-center gap-1 ${
              isLg ? 'mt-2 px-2.5 py-0.5 text-xs sm:text-sm' : 'mt-1.5 px-2 py-0.5 text-xs'
            } rounded font-extrabold border ${styles.border} ${styles.value}`}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{badgeText}</span>
          </span>
        )}
        {subtext && !badgeText && (
          <p className={`${isLg ? 'text-xs sm:text-sm mt-1.5' : 'text-xs mt-1'} font-semibold text-text-muted leading-snug`}>
            {subtext}
          </p>
        )}
      </div>
      {Icon && (
        <div
          className={`${isLg ? 'w-10 h-10' : 'w-8 h-8'} rounded flex items-center justify-center flex-shrink-0 ${styles.iconBox}`}
        >
          <Icon className={`${isLg ? 'w-5 h-5' : 'w-4 h-4'} stroke-[2.3]`} />
        </div>
      )}
    </div>
  );
}
