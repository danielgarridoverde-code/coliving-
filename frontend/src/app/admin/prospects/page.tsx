'use client';

import Link from 'next/link';
import { Mail, Phone, Star } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { ListSkeleton, ErrorState } from '@/components/data/query-states';
import { useProspects } from '@/features/prospects/hooks';
import type { Prospect, ProspectStatus } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

const PIPELINE_STATUSES: { status: ProspectStatus; labelKey: string }[] = [
  { status: 'NEW', labelKey: 'admin.prospects.colNew' },
  { status: 'APPROVED_FOR_VISIT', labelKey: 'admin.prospects.colApprovedForVisit' },
  { status: 'VISITED', labelKey: 'admin.prospects.colVisited' },
  { status: 'APPROVED', labelKey: 'admin.prospects.colApproved' },
  { status: 'REJECTED', labelKey: 'admin.prospects.colRejected' },
];

function ProspectCard({ prospect }: { prospect: Prospect }) {
  const { t } = useI18n();
  const name = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || t('admin.prospects.noName');
  return (
    <Link href={`/admin/prospects/${prospect.id}`}>
      <Card className="transition-colors hover:bg-accent/50">
        <CardContent className="p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-semibold">{name}</p>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Star className="h-3.5 w-3.5" />
              {prospect.score}
            </div>
          </div>
          <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">
            {prospect.email && (
              <div className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{prospect.email}</span>
              </div>
            )}
            {prospect.phone && (
              <div className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{prospect.phone}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function PipelineColumn({ status, labelKey }: { status: ProspectStatus; labelKey: string }) {
  const { t } = useI18n();
  const { data, isLoading, isError, error, refetch } = useProspects(status);

  return (
    <div className="flex min-w-[280px] flex-1 flex-col gap-3 sm:min-w-0">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{t(labelKey)}</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{data?.length ?? 0}</span>
      </div>
      {isLoading && <ListSkeleton rows={2} />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">{t('admin.prospects.noProspects')}</p>
      )}
      {!isLoading && !isError && data?.map((p) => <ProspectCard key={p.id} prospect={p} />)}
    </div>
  );
}

export default function ProspectsPage() {
  const { t } = useI18n();
  return (
    <div>
      <PageHeader title={t('nav.items.prospects')} description={t('admin.prospects.pipelineDesc')} />
      <div className="flex flex-col gap-6 sm:flex-row sm:gap-4 sm:overflow-x-auto">
        {PIPELINE_STATUSES.map((col) => (
          <PipelineColumn key={col.status} status={col.status} labelKey={col.labelKey} />
        ))}
      </div>
    </div>
  );
}
