import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]',
  {
    variants: {
      variant: {
        default:
          'bg-[#0071E3] text-white hover:bg-[#0077ED] shadow-lolo-sm',
        destructive:
          'bg-lolo-red text-white hover:bg-lolo-red/90',
        outline:
          'border border-[rgba(0,0,0,0.15)] bg-transparent text-[#1D1D1F] hover:bg-[rgba(0,0,0,0.04)]',
        secondary:
          'bg-[rgba(0,0,0,0.05)] text-[#1D1D1F] hover:bg-[rgba(0,0,0,0.08)]',
        ghost:
          'text-[#1D1D1F] hover:bg-[rgba(0,0,0,0.04)]',
        link:
          'text-[#0071E3] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-11 px-5 py-2',
        sm:      'h-9 rounded-lg px-4 text-xs',
        lg:      'h-12 rounded-xl px-8 text-base',
        icon:    'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
