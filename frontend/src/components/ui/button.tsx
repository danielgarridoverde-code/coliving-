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
          'bg-lolo-teal text-white hover:bg-lolo-teal-dark shadow-lolo-sm',
        destructive:
          'bg-lolo-red text-white hover:bg-lolo-red/90',
        outline:
          'border-2 border-[rgba(31,58,95,0.20)] bg-transparent text-lolo-navy hover:bg-lolo-teal-bg hover:border-lolo-teal hover:text-lolo-teal',
        secondary:
          'bg-lolo-teal-bg text-lolo-navy hover:bg-lolo-beige-dark',
        ghost:
          'text-lolo-navy hover:bg-lolo-beige-dark',
        link:
          'text-lolo-teal underline-offset-4 hover:underline',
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
