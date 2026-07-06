import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-11 w-full rounded-xl border bg-white px-4 py-2 text-sm text-[#1D1D1F] ring-offset-background',
        'placeholder:text-[#AEAEB2]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] focus-visible:ring-offset-0',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'file:border-0 file:bg-transparent file:text-sm file:font-medium',
        'transition-colors duration-150',
        className,
      )}
      style={{ borderColor: 'rgba(0,0,0,0.12)' }}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
