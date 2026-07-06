import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1
          className="font-[700] leading-tight"
          style={{ color: '#1D1D1F', letterSpacing: '-0.5px', fontSize: 24, lineHeight: 1.15, margin: 0 }}
        >
          {title}
        </h1>
        {description && (
          <p className="text-[13px] mt-1" style={{ color: '#5F7488', margin: '4px 0 0' }}>
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
