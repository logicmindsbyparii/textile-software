import React from 'react';

const VARIANTS = {
  primary: 'bg-primary text-surface border-primary shadow-btn hover:bg-primary-hover hover:border-primary-hover',
  secondary: 'bg-surface text-text-main border-border shadow-xs hover:bg-bg hover:border-border-strong',
  soft: 'bg-primary-light text-primary border-primary/20 hover:bg-primary hover:text-surface hover:border-primary',
  success: 'bg-success text-surface border-success shadow-btn hover:brightness-110',
  danger: 'bg-danger text-surface border-danger shadow-btn hover:brightness-110',
  outlineDanger: 'bg-surface text-danger border-danger/35 shadow-xs hover:bg-danger hover:text-surface hover:border-danger',
  accent: 'bg-accent text-surface border-accent shadow-btn hover:brightness-110',
  info: 'bg-info text-surface border-info shadow-btn hover:brightness-110',
};

const SIZES = {
  sm: 'min-h-[28px] px-2.5 py-0.5 text-xs border whitespace-nowrap gap-1',
  md: 'min-h-[34px] px-3 py-1 text-sm border whitespace-nowrap gap-1.5',
  lg: 'min-h-[40px] px-4 py-1.5 text-sm sm:text-base border whitespace-nowrap gap-1.5',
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
      className={`inline-flex items-center justify-center rounded font-bold tracking-[-0.005em] transition-[background-color,border-color,color,box-shadow,filter,transform] duration-150 select-none cursor-pointer active:translate-y-px disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0 ${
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
