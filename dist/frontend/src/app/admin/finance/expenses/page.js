"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ExpensesPage;
const react_1 = require("react");
const react_hook_form_1 = require("react-hook-form");
const zod_1 = require("@hookform/resolvers/zod");
const zod_2 = require("zod");
const lucide_react_1 = require("lucide-react");
const page_header_1 = require("@/components/layout/page-header");
const button_1 = require("@/components/ui/button");
const input_1 = require("@/components/ui/input");
const label_1 = require("@/components/ui/label");
const card_1 = require("@/components/ui/card");
const select_1 = require("@/components/ui/select");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/finance-ops/hooks");
const api_1 = require("@/features/finance-ops/api");
const hooks_2 = require("@/features/properties/hooks");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const NO_ROOM = 'NONE';
const expenseSchema = zod_2.z.object({
    property_id: zod_2.z.string().min(1, 'Property is required'),
    room_id: zod_2.z.string().optional(),
    category: zod_2.z.enum(api_1.EXPENSE_CATEGORIES),
    amount: zod_2.z.coerce.number().positive('Amount must be greater than zero'),
    expense_date: zod_2.z.string().min(1, 'Expense date is required'),
    vendor: zod_2.z.string().optional(),
});
function CreateExpenseDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data: properties } = (0, hooks_2.useProperties)();
    const createExpense = (0, hooks_1.useCreateExpense)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(expenseSchema),
        defaultValues: {
            room_id: NO_ROOM,
            category: 'OTHER',
            expense_date: new Date().toISOString().slice(0, 10),
        },
    });
    const propertyId = watch('property_id');
    const { data: rooms } = (0, hooks_2.useRooms)(propertyId);
    const onSubmit = (values) => {
        createExpense.mutate({
            property_id: values.property_id,
            room_id: values.room_id && values.room_id !== NO_ROOM ? values.room_id : undefined,
            category: values.category,
            amount: values.amount,
            expense_date: values.expense_date,
            vendor: values.vendor || undefined,
        }, {
            onSuccess: () => {
                reset();
                setOpen(false);
            },
        });
    };
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm">
          <lucide_react_1.Plus className="mr-2 h-4 w-4"/>
          New Expense
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New Expense</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label_1.Label>Property</label_1.Label>
            <select_1.Select value={propertyId ?? ''} onValueChange={(v) => {
            setValue('property_id', v);
            setValue('room_id', NO_ROOM);
        }}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a property"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {properties?.map((p) => (<select_1.SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.property_id && <p className="text-sm text-destructive">{errors.property_id.message}</p>}
          </div>
          <div className="space-y-2">
            <label_1.Label>Room (optional)</label_1.Label>
            <select_1.Select value={watch('room_id') ?? NO_ROOM} onValueChange={(v) => setValue('room_id', v)} disabled={!propertyId}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Whole property"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                <select_1.SelectItem value={NO_ROOM}>Whole property</select_1.SelectItem>
                {rooms?.map((r) => (<select_1.SelectItem key={r.id} value={r.id}>
                    {r.name}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
          </div>
          <div className="space-y-2">
            <label_1.Label>Category</label_1.Label>
            <select_1.Select value={watch('category')} onValueChange={(v) => setValue('category', v)}>
              <select_1.SelectTrigger>
                <select_1.SelectValue placeholder="Select a category"/>
              </select_1.SelectTrigger>
              <select_1.SelectContent>
                {api_1.EXPENSE_CATEGORIES.map((c) => (<select_1.SelectItem key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </select_1.SelectItem>))}
              </select_1.SelectContent>
            </select_1.Select>
            {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="amount">Amount</label_1.Label>
              <input_1.Input id="amount" type="number" step="0.01" {...register('amount')}/>
              {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="expense_date">Date</label_1.Label>
              <input_1.Input id="expense_date" type="date" {...register('expense_date')}/>
              {errors.expense_date && <p className="text-sm text-destructive">{errors.expense_date.message}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="vendor">Vendor (optional)</label_1.Label>
            <input_1.Input id="vendor" {...register('vendor')}/>
          </div>
          {createExpense.isError && (<p className="text-sm text-destructive">
              {createExpense.error instanceof api_client_1.ApiError ? createExpense.error.message : 'Failed to create expense'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createExpense.isPending}>
              {createExpense.isPending ? 'Creating…' : 'Create Expense'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function ExpenseCard({ expense }) {
    const location = [expense.property_name, expense.room_name].filter(Boolean).join(' · ');
    return (<card_1.Card>
      <card_1.CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{expense.vendor || 'Expense'}</p>
            <p className="truncate text-sm text-muted-foreground">{location || '—'}</p>
          </div>
          <status_badge_1.StatusBadge status={expense.category}/>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Date</dt>
            <dd>{(0, utils_1.formatDate)(expense.expense_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd>{(0, utils_1.formatMoney)(expense.amount)}</dd>
          </div>
        </dl>
      </card_1.CardContent>
    </card_1.Card>);
}
function ExpensesPage() {
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useExpenses)();
    return (<div>
      <page_header_1.PageHeader title="Expenses" description="Operating expenses recorded against properties" actions={<CreateExpenseDialog />}/>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No expenses" description="Recorded property expenses will show up here."/>)}

      {!isLoading && !isError && data && data.length > 0 && (<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((expense) => (<ExpenseCard key={expense.id} expense={expense}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map