"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = UsersPage;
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
const badge_1 = require("@/components/ui/badge");
const select_1 = require("@/components/ui/select");
const tabs_1 = require("@/components/ui/tabs");
const status_badge_1 = require("@/components/data/status-badge");
const query_states_1 = require("@/components/data/query-states");
const dialog_1 = require("@/components/ui/dialog");
const hooks_1 = require("@/features/users/hooks");
const users_1 = require("@/types/users");
const utils_1 = require("@/lib/utils");
const api_client_1 = require("@/lib/api-client");
const ROLE_TABS = ['ALL', ...users_1.USER_ROLES.filter((r) => r !== 'SYSTEM')];
const userSchema = zod_2.z.object({
    username: zod_2.z.string().optional(),
    email: zod_2.z.string().optional(),
    phone: zod_2.z.string().optional(),
    first_name: zod_2.z.string().optional(),
    last_name: zod_2.z.string().optional(),
    role: zod_2.z.enum(users_1.CREATABLE_ROLES),
    pin: zod_2.z.string().min(4, 'PIN must be at least 4 characters'),
});
function CreateUserDialog() {
    const [open, setOpen] = (0, react_1.useState)(false);
    const createUser = (0, hooks_1.useCreateUser)();
    const { register, handleSubmit, reset, watch, setValue, formState: { errors }, } = (0, react_hook_form_1.useForm)({
        resolver: (0, zod_1.zodResolver)(userSchema),
        defaultValues: { role: 'ADMIN' },
    });
    const onSubmit = (values) => {
        createUser.mutate({
            username: values.username || undefined,
            email: values.email || undefined,
            phone: values.phone || undefined,
            first_name: values.first_name || undefined,
            last_name: values.last_name || undefined,
            role: values.role,
            pin: values.pin,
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
          New Staff
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent className="max-w-xl">
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>New User</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="first_name">First Name</label_1.Label>
              <input_1.Input id="first_name" {...register('first_name')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="last_name">Last Name</label_1.Label>
              <input_1.Input id="last_name" {...register('last_name')}/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="email">Email</label_1.Label>
              <input_1.Input id="email" type="email" {...register('email')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label htmlFor="phone">Phone</label_1.Label>
              <input_1.Input id="phone" {...register('phone')}/>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label_1.Label htmlFor="username">Username</label_1.Label>
              <input_1.Input id="username" {...register('username')}/>
            </div>
            <div className="space-y-2">
              <label_1.Label>Role</label_1.Label>
              <select_1.Select value={watch('role')} onValueChange={(v) => setValue('role', v)}>
                <select_1.SelectTrigger>
                  <select_1.SelectValue />
                </select_1.SelectTrigger>
                <select_1.SelectContent>
                  {users_1.CREATABLE_ROLES.map((r) => (<select_1.SelectItem key={r} value={r}>
                      {r}
                    </select_1.SelectItem>))}
                </select_1.SelectContent>
              </select_1.Select>
            </div>
          </div>
          <div className="space-y-2">
            <label_1.Label htmlFor="pin">PIN</label_1.Label>
            <input_1.Input id="pin" type="password" inputMode="numeric" {...register('pin')}/>
            {errors.pin && <p className="text-sm text-destructive">{errors.pin.message}</p>}
          </div>
          {createUser.isError && (<p className="text-sm text-destructive">
              {createUser.error instanceof api_client_1.ApiError ? createUser.error.message : 'Failed to create user'}
            </p>)}
          <dialog_1.DialogFooter>
            <button_1.Button type="submit" disabled={createUser.isPending}>
              {createUser.isPending ? 'Saving…' : 'Save'}
            </button_1.Button>
          </dialog_1.DialogFooter>
        </form>
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function SessionsDialog({ user }) {
    const [open, setOpen] = (0, react_1.useState)(false);
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useUserSessions)(user.id, open);
    return (<dialog_1.Dialog open={open} onOpenChange={setOpen}>
      <dialog_1.DialogTrigger asChild>
        <button_1.Button size="sm" variant="outline">
          <lucide_react_1.History className="mr-2 h-3.5 w-3.5"/>
          Sessions
        </button_1.Button>
      </dialog_1.DialogTrigger>
      <dialog_1.DialogContent>
        <dialog_1.DialogHeader>
          <dialog_1.DialogTitle>Sessions — {`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username || user.email || user.id}</dialog_1.DialogTitle>
        </dialog_1.DialogHeader>
        {isLoading && <query_states_1.ListSkeleton />}
        {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
        {!isLoading && !isError && data?.length === 0 && (<query_states_1.EmptyState title="No sessions" description="Login sessions for this user will show up here."/>)}
        {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
            {data.map((s) => (<card_1.Card key={s.id}>
                <card_1.CardContent className="flex items-center justify-between gap-4 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.browser ?? s.device ?? 'Unknown device'}</p>
                    <p className="text-xs text-muted-foreground">
                      {s.ip ?? 'Unknown IP'} · Started {(0, utils_1.formatDate)(s.started_at)}
                      {s.ended_at ? ` · Ended ${(0, utils_1.formatDate)(s.ended_at)}` : ''}
                    </p>
                  </div>
                  <badge_1.Badge variant={s.ended_at ? 'secondary' : 'success'} className="shrink-0">
                    {s.ended_at ? 'Ended' : 'Active'}
                  </badge_1.Badge>
                </card_1.CardContent>
              </card_1.Card>))}
          </div>)}
      </dialog_1.DialogContent>
    </dialog_1.Dialog>);
}
function UserCard({ user }) {
    const setStatus = (0, hooks_1.useSetUserStatus)();
    const isActive = user.status === 'ACTIVE';
    return (<card_1.Card>
      <card_1.CardContent className="flex items-start justify-between gap-4 p-4">
        <div className="flex min-w-0 items-start gap-3">
          <lucide_react_1.UserCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"/>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium">{`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username || user.email || user.id}</p>
              <badge_1.Badge variant="outline">{user.role}</badge_1.Badge>
              <status_badge_1.StatusBadge status={user.status}/>
            </div>
            <p className="text-sm text-muted-foreground">{[user.email, user.phone].filter(Boolean).join(' · ') || '—'}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Last login {user.last_login ? (0, utils_1.formatDate)(user.last_login) : 'Never'} · Created {(0, utils_1.formatDate)(user.created_at)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <SessionsDialog user={user}/>
          <button_1.Button size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate({ id: user.id, status: isActive ? 'INACTIVE' : 'ACTIVE' })}>
            {isActive ? 'Deactivate' : 'Activate'}
          </button_1.Button>
        </div>
      </card_1.CardContent>
    </card_1.Card>);
}
function UsersPage() {
    const [roleFilter, setRoleFilter] = (0, react_1.useState)('ALL');
    const { data, isLoading, isError, error, refetch } = (0, hooks_1.useUsers)(roleFilter === 'ALL' ? undefined : roleFilter);
    return (<div>
      <page_header_1.PageHeader title="Staff & Users" description="All user accounts on this tenant" actions={<CreateUserDialog />}/>

      <tabs_1.Tabs value={roleFilter} onValueChange={(v) => setRoleFilter(v)} className="mb-4">
        <tabs_1.TabsList>
          {ROLE_TABS.map((r) => (<tabs_1.TabsTrigger key={r} value={r}>
              {r}
            </tabs_1.TabsTrigger>))}
        </tabs_1.TabsList>
      </tabs_1.Tabs>

      {isLoading && <query_states_1.ListSkeleton />}
      {isError && <query_states_1.ErrorState error={error} onRetry={() => refetch()}/>}
      {!isLoading && !isError && data?.length === 0 && <query_states_1.EmptyState title="No users" description="User accounts will show up here."/>}

      {!isLoading && !isError && data && data.length > 0 && (<div className="space-y-2">
          {data.map((user) => (<UserCard key={user.id} user={user}/>))}
        </div>)}
    </div>);
}
//# sourceMappingURL=page.js.map