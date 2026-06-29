import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-11 w-full rounded-xl border bg-white px-4 py-2 text-sm text-lolo-navy ring-offset-background',
        'placeholder:text-lolo-text3',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lolo-teal focus-visible:ring-offset-0',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        'transition-colors duration-150',
        className,
      )}
      style={{ borderColor: 'rgba(31,58,95,0.16)' }}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
