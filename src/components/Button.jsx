import React from 'react';

const VARIANTS = {
  primary: 'bg-primary text-surface border-2 border-primary hover:bg-primary-hover hover:border-primary-hover',
  secondary: 'bg-surface text-text-main border-2 border-border hover:bg-bg',
  soft: 'bg-primary-light text-primary border-2 border-primary hover:bg-primary hover:text-surface',
  success: 'bg-success text-surface border-2 border-success hover:opacity-90',
  danger: 'bg-danger text-surface border-2 border-danger hover:opacity-90',
  outlineDanger: 'bg-surface text-danger border-2 border-danger hover:bg-danger hover:text-surface',
  accent: 'bg-accent text-surface border-2 border-accent hover:opacity-90',
  info: 'bg-info text-surface border-2 border-info hover:opacity-90',
};

export default function Button({
  children,
  icon: Icon,
  variant = 'primary',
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
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded text-base font-bold transition-colors select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="w-5 h-5 flex-shrink-0 stroke-[2.4]" />}
      {children && <span>{children}</span>}
    </button>
  );
}
