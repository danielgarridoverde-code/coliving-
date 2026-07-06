'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useExpensesPaged, useCreateExpense } from '@/features/finance-ops/hooks';
import { Pagination } from '@/components/ui/pagination';
import { EXPENSE_CATEGORIES } from '@/features/finance-ops/api';
import { useProperties, useRooms } from '@/features/properties/hooks';
import { formatMoney, formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import type { Expense } from '@/types/domain';
import { useI18n } from '@/lib/i18n';

const NO_ROOM = 'NONE';

const expenseSchema = z.object({
  property_id: z.string().min(1, 'Property is required'),
  room_id: z.string().optional(),
  category: z.enum(EXPENSE_CATEGORIES),
  amount: z.coerce.number().positive('Amount must be greater than zero'),
  expense_date: z.string().min(1, 'Expense date is required'),
  vendor: z.string().optional(),
});

type ExpenseForm = z.infer<typeof expenseSchema>;

function CreateExpenseDialog() {
  const [open, setOpen] = useState(false);
  const { data: properties } = useProperties();
  const createExpense = useCreateExpense();
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ExpenseForm>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      room_id: NO_ROOM,
      category: 'OTHER',
      expense_date: new Date().toISOString().slice(0, 10),
    },
  });

  const propertyId = watch('property_id');
  const { data: rooms } = useRooms(propertyId);

  const onSubmit = (values: ExpenseForm) => {
    createExpense.mutate(
      {
        property_id: values.property_id,
        room_id: values.room_id && values.room_id !== NO_ROOM ? values.room_id : undefined,
        category: values.category,
        amount: values.amount,
        expense_date: values.expense_date,
        vendor: values.vendor || undefined,
      },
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
          <Plus className="mr-2 h-4 w-4" />
          New Expense
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Expense</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Property</Label>
            <Select
              value={propertyId ?? ''}
              onValueChange={(v) => {
                setValue('property_id', v);
                setValue('room_id', NO_ROOM);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a property" />
              </SelectTrigger>
              <SelectContent>
                {properties?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.property_id && <p className="text-sm text-destructive">{errors.property_id.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>Room (optional)</Label>
            <Select value={watch('room_id') ?? NO_ROOM} onValueChange={(v) => setValue('room_id', v)} disabled={!propertyId}>
              <SelectTrigger>
                <SelectValue placeholder="Whole property" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_ROOM}>Whole property</SelectItem>
                {rooms?.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={watch('category')} onValueChange={(v) => setValue('category', v as ExpenseForm['category'])}>
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {EXPENSE_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" step="0.01" {...register('amount')} />
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="expense_date">Date</Label>
              <Input id="expense_date" type="date" {...register('expense_date')} />
              {errors.expense_date && <p className="text-sm text-destructive">{errors.expense_date.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="vendor">Vendor (optional)</Label>
            <Input id="vendor" {...register('vendor')} />
          </div>
          {createExpense.isError && (
            <p className="text-sm text-destructive">
              {createExpense.error instanceof ApiError ? createExpense.error.message : 'Failed to create expense'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createExpense.isPending}>
              {createExpense.isPending ? 'Creating…' : 'Create Expense'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExpenseCard({ expense }: { expense: Expense }) {
  const location = [expense.property_name, expense.room_name].filter(Boolean).join(' · ');

  return (
    <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)', transition:'background .15s' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='#fff'}
    >
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8, marginBottom:10 }}>
        <div style={{ minWidth:0 }}>
          <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{expense.vendor || 'Expense'}</p>
          <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{location || '—'}</p>
        </div>
        <StatusBadge status={expense.category} />
      </div>
      <dl style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
        <div>
          <dt style={{ fontSize:11, color:'#8FA0B0' }}>Fecha</dt>
          <dd style={{ fontSize:13, color:'#1D1D1F', fontWeight:500 }}>{formatDate(expense.expense_date)}</dd>
        </div>
        <div>
          <dt style={{ fontSize:11, color:'#8FA0B0' }}>Monto</dt>
          <dd style={{ fontSize:13, color:'#1D1D1F', fontWeight:600 }}>{formatMoney(expense.amount)}</dd>
        </div>
      </dl>
    </div>
  );
}

export default function ExpensesPage() {
  const { t } = useI18n();
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const { data: paged, isLoading, isError, error, refetch } = useExpensesPaged(undefined, limit, offset);
  const data = paged?.data ?? [];
  const total = paged?.total ?? 0;

  return (
    <div>
      <PageHeader title={t('admin.finance.expenses.title')} description={t('admin.finance.expenses.description')} actions={<CreateExpenseDialog />} />

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data.length === 0 && (
        <EmptyState title={t('admin.finance.expenses.empty')} description={t('admin.finance.expenses.emptyDesc')} />
      )}

      {!isLoading && !isError && data.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((expense) => (
              <ExpenseCard key={expense.id} expense={expense} />
            ))}
          </div>
          <Pagination total={total} limit={limit} offset={offset} onOffsetChange={setOffset} onLimitChange={(l) => { setLimit(l); setOffset(0); }} />
        </>
      )}
    </div>
  );
}
