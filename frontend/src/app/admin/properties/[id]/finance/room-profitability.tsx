'use client';

import { ListSkeleton } from '@/components/data/query-states';
import { formatMoney } from '@/lib/utils';
import { useRoomReport } from '@/features/finance/hooks';
import type { Room } from '@/types/domain';

function num(value: string | number | null | undefined) {
  if (value == null) return null;
  return typeof value === 'string' ? Number(value) : value;
}

export function RoomProfitabilityRow({ room }: { room: Room }) {
  const { data, isLoading } = useRoomReport(room.id);

  if (isLoading) return <ListSkeleton rows={1} />;

  const latest = data && data.length > 0 ? [...data].sort((a, b) => a.period.localeCompare(b.period)).at(-1) : undefined;

  if (!latest) {
    return (
      <div className="flex items-center justify-between rounded-md border border-dashed p-3 text-sm">
        <span className="font-medium">{room.name}</span>
        <span className="text-muted-foreground">No financial data yet</span>
      </div>
    );
  }

  const noi = num(latest.noi);
  const cashFlow = num(latest.cash_flow);
  const roi = num(latest.roi);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm">
      <span className="font-medium">{room.name}</span>
      <div className="flex flex-wrap gap-4 text-muted-foreground">
        <span>NOI: {noi != null ? formatMoney(noi) : '—'}</span>
        <span>Cash Flow: {cashFlow != null ? formatMoney(cashFlow) : '—'}</span>
        <span>ROI: {roi != null ? `${(roi * 100).toFixed(1)}%` : '—'}</span>
      </div>
    </div>
  );
}
