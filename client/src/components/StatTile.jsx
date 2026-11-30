import React from 'react';

const TONE_MAP = {
  default: {
    bar: '',
    iconBox: 'bg-primary-light text-primary',
    value: 'text-text-main',
    badge: 'bg-primary-light text-primary',
  },
  primary: {
    bar: 'bg-primary',
    iconBox: 'bg-primary text-zari',
    value: 'text-primary',
    badge: 'bg-primary-light text-primary',
  },
  success: {
    bar: 'bg-success',
    iconBox: 'bg-success/10 text-success',
    value: 'text-success',
    badge: 'bg-success/10 text-success',
  },
  accent: {
    bar: 'bg-accent',
    iconBox: 'bg-accent/10 text-accent',
    value: 'text-accent',
    badge: 'bg-accent/10 text-accent',
  },
  danger: {
    bar: 'bg-danger',
    iconBox: 'bg-danger/10 text-danger',
    value: 'text-danger',
    badge: 'bg-danger/10 text-danger',
  },
  info: {
    bar: 'bg-info',
    iconBox: 'bg-info/10 text-info',
    value: 'text-info',
    badge: 'bg-info/10 text-info',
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
      className={`relative overflow-hidden bg-surface border border-border rounded-card shadow-soft ${
        isLg ? 'min-h-[112px] px-4 py-3.5 gap-3' : 'px-3.5 py-2.5 gap-2.5'
      } flex items-start justify-between ${
        onClick ? 'cursor-pointer transition-[border-color,box-shadow] duration-150 hover:border-border-strong hover:shadow-card' : ''
      } ${className}`}
    >
      {styles.bar && <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] ${styles.bar}`} />}
      <div className="min-w-0 flex-1">
        <p className={`${isLg ? 'text-sm' : 'text-xs'} font-semibold text-text-muted leading-tight`}>{label}</p>
        <p
          className={`font-display tabular-nums tracking-[-0.02em] ${
            isLg ? 'text-2xl sm:text-[27px] mt-1.5' : 'text-lg sm:text-xl mt-0.5'
          } font-bold break-words leading-tight ${styles.value}`}
        >
          {value}
        </p>
        {badgeText && (
          <span
            className={`inline-flex items-center gap-1 ${
              isLg ? 'mt-2 px-2.5 py-0.5 text-xs sm:text-sm' : 'mt-1.5 px-2 py-0.5 text-xs'
            } rounded-full font-bold ${styles.badge}`}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{badgeText}</span>
          </span>
        )}
        {subtext && !badgeText && (
          <p className={`${isLg ? 'text-xs sm:text-sm mt-1.5' : 'text-xs mt-1'} font-medium text-text-muted leading-snug`}>
            {subtext}
          </p>
        )}
      </div>
      {Icon && (
        <div
          className={`${isLg ? 'w-10 h-10' : 'w-8 h-8'} rounded-full flex items-center justify-center flex-shrink-0 ${styles.iconBox}`}
        >
          <Icon className={`${isLg ? 'w-5 h-5' : 'w-4 h-4'} stroke-[2.2]`} />
        </div>
      )}
    </div>
  );
}
