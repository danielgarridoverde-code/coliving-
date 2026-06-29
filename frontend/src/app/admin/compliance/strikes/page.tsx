'use client';

import { ShieldX, AlertCircle } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { formatDate } from '@/lib/utils';
import { useState } from 'react';
import { useStrikesPaged } from '@/features/compliance/hooks';
import { Pagination } from '@/components/ui/pagination';
import type { Strike } from '@/types/compliance';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';

const STRIKE_BAR_COUNT = 3;

function StrikeProgress({ count }: { count: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: STRIKE_BAR_COUNT }).map((_, i) => (
        <div
          key={i}
          className={`h-2 flex-1 rounded-full ${i < count ? 'bg-red-500' : 'bg-gray-200 dark:bg-gray-700'}`}
        />
      ))}
    </div>
  );
}

export default function StrikesPage() {
  const { t } = useI18n();
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const { data: paged, isLoading, isError, error, refetch } = useStrikesPaged(undefined, limit, offset);
  const data = paged?.data ?? [];
  const total = paged?.total ?? 0;

  // Group by resident
  const byResident = new Map<string, { name: string; count: number; strikes: Strike[] }>();
  for (const s of data) {
    const key = s.resident_id;
    const name = [s.resident_first_name, s.resident_last_name].filter(Boolean).join(' ') || t('admin.residents.noName');
    if (!byResident.has(key)) byResident.set(key, { name, count: 0, strikes: [] });
    const entry = byResident.get(key)!;
    entry.strikes.push(s);
    entry.count = Math.max(entry.count, s.strike_count ?? entry.strikes.length);
  }

  // Sort: most strikes first, then by latest
  const residents = [...byResident.entries()].sort((a, b) => b[1].count - a[1].count);
  const critical = residents.filter(([, r]) => r.count >= 3);
  const warning = residents.filter(([, r]) => r.count === 2);
  const normal = residents.filter(([, r]) => r.count < 2);

  return (
    <div>
      <PageHeader
        title={t('admin.compliance.strikes.title')}
        description={t('admin.compliance.strikes.description')}
      />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title={t('admin.compliance.strikes.empty')} description={t('admin.compliance.strikes.emptyDesc')} />
      )}

      {!isLoading && !isError && data.length > 0 && (
        <>
        <div className="space-y-6">
          {critical.length > 0 && (
            <section>
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <h2 className="text-xs font-semibold uppercase tracking-wide text-red-600">
                  {t('admin.compliance.strikes.sectionEviction', { n: critical.length })}
                </h2>
              </div>
              <div className="space-y-3">
                {critical.map(([residentId, { name, count, strikes }]) => (
                  <ResidentStrikeCard key={residentId} residentId={residentId} name={name} count={count} strikes={strikes} />
                ))}
              </div>
            </section>
          )}

          {warning.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-orange-600 mb-3">
                {t('admin.compliance.strikes.sectionAtRisk', { n: warning.length })}
              </h2>
              <div className="space-y-3">
                {warning.map(([residentId, { name, count, strikes }]) => (
                  <ResidentStrikeCard key={residentId} residentId={residentId} name={name} count={count} strikes={strikes} />
                ))}
              </div>
            </section>
          )}

          {normal.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                {t('admin.compliance.strikes.sectionHistory', { n: normal.length })}
              </h2>
              <div className="space-y-3">
                {normal.map(([residentId, { name, count, strikes }]) => (
                  <ResidentStrikeCard key={residentId} residentId={residentId} name={name} count={count} strikes={strikes} />
                ))}
              </div>
            </section>
          )}
        </div>
        <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={(l) => { setLimit(l); setOffset(0); }} />
        </>
      )}
    </div>
  );
}

function ResidentStrikeCard({
  residentId,
  name,
  count,
  strikes,
}: {
  residentId: string;
  name: string;
  count: number;
  strikes: Strike[];
}) {
  const { t } = useI18n();
  return (
    <Card className={count >= 3 ? 'border-red-300 dark:border-red-800' : count === 2 ? 'border-orange-200 dark:border-orange-900' : ''}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/admin/residents/${residentId}`} className="font-semibold hover:underline">
              {name}
            </Link>
            <p className="text-xs text-muted-foreground mt-0.5">{t('admin.compliance.strikes.strikeCount', { n: count })}</p>
          </div>
          {count >= 3 && (
            <span className="shrink-0 rounded-full bg-red-100 dark:bg-red-900/30 px-2 py-0.5 text-xs font-semibold text-red-700 dark:text-red-400">
              {t('admin.compliance.strikes.evictionIssued')}
            </span>
          )}
        </div>

        <StrikeProgress count={count} />

        <div className="space-y-1.5">
          {strikes.map((s) => (
            <div key={s.id} className="flex items-start gap-2 text-sm">
              <ShieldX className="h-3.5 w-3.5 mt-0.5 shrink-0 text-red-500" />
              <div className="flex-1 min-w-0">
                <p className="text-sm">{s.reason}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(s.created_at)}
                  {s.issued_by_first_name ? ` · ${s.issued_by_first_name} ${s.issued_by_last_name ?? ''}`.trim() : ''}
                  {s.rule_type ? ` · ${s.rule_type}` : ''}
                </p>
              </div>
              {s.notified_at && (
                <StatusBadge status="NOTIFIED" />
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
