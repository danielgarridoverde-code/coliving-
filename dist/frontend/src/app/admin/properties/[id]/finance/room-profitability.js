"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomProfitabilityRow = RoomProfitabilityRow;
const query_states_1 = require("@/components/data/query-states");
const utils_1 = require("@/lib/utils");
const hooks_1 = require("@/features/finance/hooks");
function num(value) {
    if (value == null)
        return null;
    return typeof value === 'string' ? Number(value) : value;
}
function RoomProfitabilityRow({ room }) {
    const { data, isLoading } = (0, hooks_1.useRoomReport)(room.id);
    if (isLoading)
        return <query_states_1.ListSkeleton rows={1}/>;
    const latest = data && data.length > 0 ? [...data].sort((a, b) => a.period.localeCompare(b.period)).at(-1) : undefined;
    if (!latest) {
        return (<div className="flex items-center justify-between rounded-md border border-dashed p-3 text-sm">
        <span className="font-medium">{room.name}</span>
        <span className="text-muted-foreground">No financial data yet</span>
      </div>);
    }
    const noi = num(latest.noi);
    const cashFlow = num(latest.cash_flow);
    const roi = num(latest.roi);
    return (<div className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm">
      <span className="font-medium">{room.name}</span>
      <div className="flex flex-wrap gap-4 text-muted-foreground">
        <span>NOI: {noi != null ? (0, utils_1.formatMoney)(noi) : '—'}</span>
        <span>Cash Flow: {cashFlow != null ? (0, utils_1.formatMoney)(cashFlow) : '—'}</span>
        <span>ROI: {roi != null ? `${(roi * 100).toFixed(1)}%` : '—'}</span>
      </div>
    </div>);
}
//# sourceMappingURL=room-profitability.js.map