import React from 'react';

const VARIANTS = {
  primary: 'bg-primary text-surface border-primary hover:bg-primary-hover hover:border-primary-hover',
  secondary: 'bg-surface text-text-main border-border hover:bg-bg',
  soft: 'bg-primary-light text-primary border-primary hover:bg-primary hover:text-surface',
  success: 'bg-success text-surface border-success hover:opacity-90',
  danger: 'bg-danger text-surface border-danger hover:opacity-90',
  outlineDanger: 'bg-surface text-danger border-danger hover:bg-danger hover:text-surface',
  accent: 'bg-accent text-surface border-accent hover:opacity-90',
  info: 'bg-info text-surface border-info hover:opacity-90',
};

const SIZES = {
  sm: 'min-h-[28px] px-2.5 py-0.5 text-xs border whitespace-nowrap gap-1',
  md: 'min-h-[34px] px-3 py-1 text-sm border whitespace-nowrap gap-1.5',
  lg: 'min-h-[40px] px-4 py-1.5 text-sm sm:text-base border-2 whitespace-nowrap gap-1.5',
};

const ICON_SIZES = {
  sm: 'w-3.5 h-3.5 stroke-[2.2]',
  md: 'w-4 h-4 stroke-[2.2]',
  lg: 'w-4 h-4 stroke-[2.3]',
};

const CHILD_GAPS = {
  sm: 'gap-1',
  md: 'gap-1.5',
  lg: 'gap-1.5',
};

export default function Button({
  children,
  icon: Icon,
  rightIcon: RightIcon,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  fullWidth = false,
  className = '',
  onClick,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded font-bold transition-colors select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        SIZES[size] || SIZES.md
      } ${VARIANTS[variant] || VARIANTS.primary} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {Icon && <Icon className={`flex-shrink-0 ${ICON_SIZES[size] || ICON_SIZES.md}`} />}
      {children && <span className={`inline-flex items-center ${CHILD_GAPS[size] || CHILD_GAPS.md}`}>{children}</span>}
      {RightIcon && <RightIcon className={`flex-shrink-0 ${ICON_SIZES[size] || ICON_SIZES.md}`} />}
    </button>
  );
}
