import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-4 flex items-center justify-between gap-4', className)}>
      <div className="min-w-0">
        <h1
          className="text-[18px] font-[700] leading-tight truncate"
          style={{ color: '#1F3A5F', letterSpacing: '-0.2px' }}
        >
          {title}
        </h1>
        {description && (
          <p className="text-[12px] mt-0.5" style={{ color: '#8FA0B0' }}>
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
