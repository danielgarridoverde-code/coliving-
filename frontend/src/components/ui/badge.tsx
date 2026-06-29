import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border-0 px-3 py-[3px] text-[11px] font-[600] tracking-[0.01em] transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default:     'bg-lolo-teal text-white',
        secondary:   'bg-lolo-teal-bg text-lolo-navy',
        outline:     'border border-[rgba(31,58,95,0.16)] text-lolo-navy bg-transparent',
        success:     'bg-lolo-green-bg text-lolo-green',
        warning:     'bg-lolo-terra-bg text-lolo-terra',
        destructive: 'bg-lolo-red-bg text-lolo-red',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
