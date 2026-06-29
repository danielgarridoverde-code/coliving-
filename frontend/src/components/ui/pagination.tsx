'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  total: number;
  limit: number;
  offset: number;
  onOffsetChange: (offset: number) => void;
  onLimitChange?: (limit: number) => void;
  className?: string;
}

const LIMIT_OPTIONS = [25, 50, 100];

export function Pagination({ total, limit, offset, onOffsetChange, onLimitChange, className }: PaginationProps) {
  if (total === 0) return null;

  const from = offset + 1;
  const to = Math.min(offset + limit, total);
  const hasPrev = offset > 0;
  const hasNext = offset + limit < total;

  return (
    <div className={`flex items-center justify-between gap-4 py-4 text-sm text-muted-foreground ${className ?? ''}`}>
      <span>
        {from}–{to} de {total}
      </span>
      <div className="flex items-center gap-1">
        {onLimitChange && (
          <select
            value={limit}
            onChange={(e) => {
              onLimitChange(Number(e.target.value));
              onOffsetChange(0);
            }}
            className="mr-2 rounded-md border border-input bg-background px-2 py-1 text-xs"
          >
            {LIMIT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} / pág
              </option>
            ))}
          </select>
        )}
        <button
          onClick={() => onOffsetChange(Math.max(0, offset - limit))}
          disabled={!hasPrev}
          className="rounded-md p-1 hover:bg-accent disabled:opacity-30"
          aria-label="Anterior"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          onClick={() => onOffsetChange(offset + limit)}
          disabled={!hasNext}
          className="rounded-md p-1 hover:bg-accent disabled:opacity-30"
          aria-label="Siguiente"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
