"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusBadge = StatusBadge;
const badge_1 = require("@/components/ui/badge");
const STATUS_VARIANTS = {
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
    FINISHED: 'secondary',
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
function StatusBadge({ status, className }) {
    const variant = STATUS_VARIANTS[status] ?? 'outline';
    return (<badge_1.Badge variant={variant} className={className}>
      {status.replace(/_/g, ' ')}
    </badge_1.Badge>);
}
//# sourceMappingURL=status-badge.js.map