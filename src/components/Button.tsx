// Reusable Button component with variants.
import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Spinner } from './Icons';

type Variant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-navy-600 hover:bg-navy-700 text-white shadow-sm focus:ring-navy-300',
  secondary:
    'bg-teal-600 hover:bg-teal-700 text-white shadow-sm focus:ring-teal-300',
  outline:
    'border border-gray-300 bg-white text-navy-700 hover:bg-gray-50 focus:ring-gray-200',
  danger:
    'bg-red-600 hover:bg-red-700 text-white shadow-sm focus:ring-red-300',
  ghost:
    'bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-200',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 disabled:opacity-60 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner size={16} />}
      {children}
    </button>
  );
}
