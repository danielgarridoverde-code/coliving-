import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border-0 px-3 py-[3px] text-[11px] font-[600] tracking-[0.01em] transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default:     'bg-[#0071E3] text-white',
        secondary:   'bg-[rgba(0,113,227,0.08)] text-[#0071E3]',
        outline:     'border border-[rgba(0,0,0,0.12)] text-[#1D1D1F] bg-transparent',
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
