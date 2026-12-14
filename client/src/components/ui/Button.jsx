import React from 'react';
import { cn } from '../../lib/utils';

export const Button = React.forwardRef(
  ({ className, variant = 'primary', size = 'default', children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer';

    const variants = {
      primary: 'bg-brand-maroon text-white hover:bg-brand-kumkum shadow-sm',
      secondary: 'bg-accent-gold text-brand-kumkum font-semibold hover:bg-accent-gold-hover shadow-sm',
      outline: 'border border-border-color bg-white text-text-primary hover:bg-bg-base',
      danger: 'bg-status-sos text-white hover:bg-red-700 shadow-sm',
      ghost: 'hover:bg-border-color/40 text-text-primary',
    };

    const sizes = {
      default: 'h-9 px-4 py-2 text-sm',
      sm: 'h-8 rounded-md px-3 text-xs',
      lg: 'h-11 rounded-lg px-6 text-sm',
      icon: 'h-9 w-9',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant] || variants.primary, sizes[size] || sizes.default, className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
