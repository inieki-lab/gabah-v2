// src/components/ui/Button.tsx
// Primary button primitive for GABAH V2.
// Variants: primary, secondary, danger, ghost
// Sizes: sm, md, lg

import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  ...rest
}) => {
  const baseClasses = 'inline-flex items-center justify-center gap-2 font-medium ';
  const variantClasses = {
    primary: 'bg-primary text-white hover:bg-primary-hover ',
    secondary: 'bg-bg-elevated text-text-primary border border-border hover:bg-border-light ',
    danger: 'bg-danger text-white hover:bg-danger-light ',
    success: 'bg-success text-white hover:bg-success-light ',
    ghost: 'bg-transparent text-text-secondary hover:bg-bg-hover ',
  } as Record<ButtonVariant, string>;

  const sizeClasses = {
    sm: 'h-8 px-3 text-sm rounded-sm',
    md: 'h-10 px-4 text-base rounded-md',
    lg: 'h-12 px-6 text-lg rounded-lg',
  } as Record<ButtonSize, string>;

  return (
    <button
      className={`${baseClasses}${variantClasses[variant]}${sizeClasses[size]} disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-primary-focus/50 transition-colors duration-150 ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      )}
      {children}
    </button>
  );
};

export default Button;
