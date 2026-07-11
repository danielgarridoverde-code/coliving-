import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('mb-5', className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1
            className="font-[700] leading-tight"
            style={{ color: '#1D1D1F', letterSpacing: '-0.5px', fontSize: 18, lineHeight: 1.2, margin: 0 }}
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
          <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
        )}
      </div>
    </div>
  );
}
