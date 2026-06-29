'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Mail, Phone, Briefcase, Calendar, Star, MapPin, Car, Cat, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { StatusBadge } from '@/components/data/status-badge';
import { DetailSkeleton, ErrorState } from '@/components/data/query-states';
import { formatMoney, formatDate } from '@/lib/utils';
import { useProspect, useSetProspectStatus, useScheduleVisit } from '@/features/prospects/hooks';
import { useCreateResident } from '@/features/residents/hooks';
import { ApiError } from '@/lib/api-client';
import type { Prospect } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

const STATUS_TRANSITION_KEYS: Record<string, { labelKey: string; status: string; variant?: 'default' | 'destructive' | 'outline' }[]> = {
  NEW: [
    { labelKey: 'admin.prospects.approveForVisit', status: 'APPROVED_FOR_VISIT' },
    { labelKey: 'admin.prospects.reject', status: 'REJECTED', variant: 'destructive' },
  ],
  APPROVED_FOR_VISIT: [
    { labelKey: 'admin.prospects.markVisited', status: 'VISITED' },
    { labelKey: 'admin.prospects.reject', status: 'REJECTED', variant: 'destructive' },
  ],
  VISITED: [
    { labelKey: 'admin.prospects.approve', status: 'APPROVED' },
    { labelKey: 'admin.prospects.reject', status: 'REJECTED', variant: 'destructive' },
  ],
  APPROVED: [],
  REJECTED: [{ labelKey: 'admin.prospects.resetToNew', status: 'NEW', variant: 'outline' }],
};

function ConvertToResidentDialog({ prospect }: { prospect: Prospect }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const createResident = useCreateResident();

  const convertSchema = z.object({
    first_name: z.string().min(1, t('common.required')),
    last_name: z.string().min(1, t('common.required')),
    email: z.string().optional(),
    phone: z.string().optional(),
    birthday: z.string().optional(),
    pin: z.string().min(4, t('admin.prospects.pinError')),
  });
  type ConvertForm = z.infer<typeof convertSchema>;

  const { register, handleSubmit, formState: { errors } } = useForm<ConvertForm>({
    resolver: zodResolver(convertSchema),
    defaultValues: {
      first_name: prospect.first_name,
      last_name: prospect.last_name,
      email: prospect.email ?? '',
      phone: prospect.phone ?? '',
      birthday: prospect.dob ?? '',
    },
  });

  const onSubmit = (values: ConvertForm) => {
    createResident.mutate(
      {
        first_name: values.first_name,
        last_name: values.last_name,
        pin: values.pin,
        email: values.email || undefined,
        phone: values.phone || undefined,
        birthday: values.birthday || undefined,
      },
      {
        onSuccess: (result) => {
          setOpen(false);
          router.push(`/admin/residents/${result.resident.id}`);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <UserCheck className="mr-2 h-4 w-4" />
          {t('admin.prospects.convertToResident')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.prospects.createResidentAccount')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="conv_first_name">{t('admin.prospects.firstName')} *</Label>
              <Input id="conv_first_name" {...register('first_name')} />
              {errors.first_name && <p className="text-xs text-destructive">{errors.first_name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="conv_last_name">{t('admin.prospects.lastName')} *</Label>
              <Input id="conv_last_name" {...register('last_name')} />
              {errors.last_name && <p className="text-xs text-destructive">{errors.last_name.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="conv_email">{t('admin.prospects.email')}</Label>
            <Input id="conv_email" type="email" {...register('email')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conv_phone">{t('admin.prospects.phone')}</Label>
            <Input id="conv_phone" {...register('phone')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conv_birthday">{t('admin.prospects.birthDate')}</Label>
            <Input id="conv_birthday" type="date" {...register('birthday')} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="conv_pin">{t('admin.prospects.pin')} *</Label>
            <Input id="conv_pin" type="password" {...register('pin')} />
            {errors.pin && <p className="text-xs text-destructive">{errors.pin.message}</p>}
          </div>
          {createResident.isError && (
            <p className="text-sm text-destructive">
              {createResident.error instanceof ApiError ? createResident.error.message : t('admin.prospects.createError')}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createResident.isPending}>
              {createResident.isPending ? t('admin.prospects.creating') : t('admin.prospects.createResidentAccount')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ScheduleVisitDialog({ prospectId }: { prospectId: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const scheduleVisit = useScheduleVisit(prospectId);

  const visitSchema = z.object({
    scheduled_at: z.string().min(1, t('admin.prospects.visitDateRequired')),
  });
  type VisitFormValues = z.infer<typeof visitSchema>;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<VisitFormValues>({
    resolver: zodResolver(visitSchema),
  });

  const onSubmit = (values: VisitFormValues) => {
    scheduleVisit.mutate(
      { scheduled_at: new Date(values.scheduled_at).toISOString() },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Calendar className="mr-2 h-4 w-4" />
          {t('admin.prospects.scheduleVisit')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('admin.prospects.scheduleVisit')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="scheduled_at">{t('admin.prospects.visitDateTime')}</Label>
            <Input id="scheduled_at" type="datetime-local" {...register('scheduled_at')} />
            {errors.scheduled_at && <p className="text-sm text-destructive">{errors.scheduled_at.message}</p>}
          </div>
          {scheduleVisit.isError && (
            <p className="text-sm text-destructive">
              {scheduleVisit.error instanceof ApiError ? scheduleVisit.error.message : t('admin.prospects.scheduleError')}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={scheduleVisit.isPending}>
              {scheduleVisit.isPending ? t('admin.prospects.scheduling') : t('admin.prospects.scheduleVisit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function ProspectDetailPage() {
  const { t } = useI18n();
  const params = useParams<{ id: string }>();
  const { data: prospect, isLoading, isError, error, refetch } = useProspect(params.id);
  const setStatus = useSetProspectStatus(params.id);

  if (isLoading) return <DetailSkeleton />;
  if (isError || !prospect) return <ErrorState error={error} onRetry={() => refetch()} />;

  const name = [prospect.first_name, prospect.last_name].filter(Boolean).join(' ') || t('admin.prospects.noName');
  const transitions = STATUS_TRANSITION_KEYS[prospect.status] ?? [];

  return (
    <div>
      <Link
        href="/admin/prospects"
        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('admin.prospects.backToProspects')}
      </Link>

      <PageHeader
        title={name}
        description={`Score ${prospect.score}`}
        actions={
          <div className="flex flex-wrap gap-2">
            {prospect.status === 'APPROVED' && <ConvertToResidentDialog prospect={prospect} />}
            <ScheduleVisitDialog prospectId={prospect.id} />
            {transitions.map((tr) => (
              <Button
                key={tr.status}
                size="sm"
                variant={tr.variant ?? 'default'}
                disabled={setStatus.isPending}
                onClick={() => setStatus.mutate({ status: tr.status })}
              >
                {t(tr.labelKey)}
              </Button>
            ))}
          </div>
        }
      />

      {setStatus.isError && (
        <p className="mb-4 text-sm text-destructive">
          {setStatus.error instanceof ApiError ? setStatus.error.message : t('common.error')}
        </p>
      )}

      <Card className="mb-6">
        <CardContent className="flex flex-wrap items-center gap-4 p-4">
          <StatusBadge status={prospect.status} />
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Star className="h-3.5 w-3.5" />
            Score: {prospect.score}
          </div>
          {prospect.email && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Mail className="h-3.5 w-3.5" />
              {prospect.email}
            </div>
          )}
          {prospect.phone && (
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Phone className="h-3.5 w-3.5" />
              {prospect.phone}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="font-semibold">{t('admin.prospects.requestDetails')}</h2>
            {prospect.address && (
              <div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {prospect.address}
              </div>
            )}
            {prospect.employer && (
              <div className="flex items-start gap-1.5 text-sm text-muted-foreground">
                <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  {prospect.job_title ? `${prospect.job_title} ${t('admin.prospects.employer')} ` : ''}
                  {prospect.employer}
                  {prospect.tenure_months != null ? ` · ${prospect.tenure_months} ${t('admin.prospects.months')}` : ''}
                </span>
              </div>
            )}
            {prospect.monthly_income != null && (
              <p className="text-sm text-muted-foreground">{t('admin.prospects.monthlyIncome')} {formatMoney(prospect.monthly_income)}</p>
            )}
            {prospect.desired_move_in && (
              <p className="text-sm text-muted-foreground">
                {t('admin.prospects.desiredMoveIn')} {formatDate(prospect.desired_move_in)}
                {prospect.stay_duration_months != null ? ` · ${prospect.stay_duration_months} ${t('admin.prospects.months')}` : ''}
              </p>
            )}
            {prospect.move_reason && <p className="text-sm text-muted-foreground">{t('admin.prospects.reason')} {prospect.move_reason}</p>}
            {prospect.source && <p className="text-sm text-muted-foreground">{t('admin.prospects.source')} {prospect.source}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-4">
            <h2 className="font-semibold">{t('admin.prospects.other')}</h2>
            {prospect.vehicle && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Car className="h-3.5 w-3.5 shrink-0" />
                {prospect.vehicle}
                {prospect.plate ? ` · ${prospect.plate}` : ''}
              </div>
            )}
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Cat className="h-3.5 w-3.5 shrink-0" />
              {t('admin.prospects.pets')} {prospect.pets ? t('common.yes') : t('common.no')} · {t('admin.prospects.smoker')} {prospect.smoker ? t('common.yes') : t('common.no')}
            </div>
            {prospect.dob && <p className="text-sm text-muted-foreground">{t('admin.prospects.birthDate')}: {formatDate(prospect.dob)}</p>}
            <p className="text-sm text-muted-foreground">{t('admin.prospects.appliedOn')} {formatDate(prospect.created_at)}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
