import { Badge, type BadgeProps } from '@/components/ui/badge';

const STATUS_VARIANTS: Record<string, BadgeProps['variant']> = {
  // generic
  ACTIVE: 'success',
  INACTIVE: 'secondary',
  // rooms
  AVAILABLE: 'success',
  OCCUPIED: 'secondary',
  MAINTENANCE: 'warning',
  // contracts
  DRAFT: 'secondary',
  SENT: 'warning',
  SIGNED: 'success',
  RENEWED: 'success',
  FINISHED: 'secondary',
  ARCHIVED: 'secondary',
  SUSPENDED: 'destructive',
  EVICTION_NOTICE: 'destructive',
  // payments
  PENDING: 'secondary',
  PARTIAL: 'warning',
  PAID: 'success',
  OVERDUE: 'destructive',
  CONFIRMED: 'success',
  // prospects
  NEW: 'secondary',
  APPROVED_FOR_VISIT: 'warning',
  VISITED: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
  // tickets (priority)
  LOW: 'secondary',
  MEDIUM: 'warning',
  HIGH: 'warning',
  CRITICAL: 'destructive',
  // tickets / maintenance orders (status)
  IN_REVIEW: 'warning',
  ASSIGNED: 'warning',
  IN_PROGRESS: 'warning',
  RESOLVED: 'success',
  CLOSED: 'secondary',
  COMPLETED: 'success',
  // reservations
  RESERVED: 'secondary',
  CANCELLED: 'destructive',
  EXPIRED: 'secondary',
  NO_SHOW: 'destructive',
  PREMIUM: 'default',
  // deposits
  COMPLETE: 'success',
  RETAINED: 'destructive',
  PARTIAL_RETURN: 'warning',
  FULL_RETURN: 'success',
  SETTLED: 'warning',
  // insights / recommendations
  INFO: 'secondary',
  WARNING: 'warning',
  ACKNOWLEDGED: 'secondary',
  ACTED: 'success',
  DISMISSED: 'secondary',
  APPLIED: 'success',
  // investment (financing / debt service)
  REFINANCED: 'secondary',
  PAID_OFF: 'success',
  SCHEDULED: 'secondary',
  // notifications
  DELIVERED: 'success',
  READ: 'secondary',
  FAILED: 'destructive',
  // compliance (penalty status)
  NOTIFIED: 'warning',
  ACCEPTED: 'secondary',
  APPEALED: 'destructive',
};

function humanize(status: string): string {
  return status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const variant = STATUS_VARIANTS[status] ?? 'outline';
  return (
    <Badge variant={variant} className={className}>
      {humanize(status)}
    </Badge>
  );
}
