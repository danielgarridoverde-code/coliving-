'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, UserCircle, History, ShieldCheck, ShieldOff } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/status-badge';
import { ListSkeleton, ErrorState, EmptyState } from '@/components/data/query-states';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import {
  useUsers, useCreateUser, useSetUserStatus, useUserSessions,
  useModulePermissions, useGrantModulePermission, useRevokeModulePermission,
} from '@/features/users/hooks';
import { CREATABLE_ROLES, USER_ROLES, type User } from '@/types/users';
import { ADMIN_MODULES } from '@/features/users/api';
import { formatDate } from '@/lib/utils';
import { ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/lib/auth-store';

const ROLE_TABS = ['ALL', ...USER_ROLES.filter((r) => r !== 'SYSTEM')] as const;

const userSchema = z.object({
  username: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  role: z.enum(CREATABLE_ROLES),
  pin: z.string().min(4, 'El PIN debe tener al menos 4 caracteres'),
});

type UserForm = z.infer<typeof userSchema>;

function CreateUserDialog() {
  const [open, setOpen] = useState(false);
  const createUser = useCreateUser();
  const { register, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<UserForm>({
    resolver: zodResolver(userSchema),
    defaultValues: { role: 'ADMIN' },
  });

  const onSubmit = (values: UserForm) => {
    createUser.mutate(
      {
        username: values.username || undefined,
        email: values.email || undefined,
        phone: values.phone || undefined,
        first_name: values.first_name || undefined,
        last_name: values.last_name || undefined,
        role: values.role,
        pin: values.pin,
      },
      { onSuccess: () => { reset(); setOpen(false); } },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo usuario
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Nuevo usuario</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">Nombre</Label>
              <Input id="first_name" {...register('first_name')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Apellido</Label>
              <Input id="last_name" {...register('last_name')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" {...register('email')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono</Label>
              <Input id="phone" {...register('phone')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input id="username" {...register('username')} />
            </div>
            <div className="space-y-2">
              <Label>Rol</Label>
              <Select value={watch('role')} onValueChange={(v) => setValue('role', v as UserForm['role'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CREATABLE_ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="pin">PIN</Label>
            <Input id="pin" type="password" inputMode="numeric" {...register('pin')} />
            {errors.pin && <p className="text-sm text-destructive">{errors.pin.message}</p>}
          </div>
          {createUser.isError && (
            <p className="text-sm text-destructive">
              {createUser.error instanceof ApiError ? createUser.error.message : 'Error al crear usuario'}
            </p>
          )}
          <DialogFooter>
            <Button type="submit" disabled={createUser.isPending}>
              {createUser.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SessionsDialog({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError, error, refetch } = useUserSessions(user.id, open);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <History className="mr-2 h-3.5 w-3.5" />
          Sesiones
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Sesiones — {`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username || user.email || user.id}
          </DialogTitle>
        </DialogHeader>
        {isLoading && <ListSkeleton />}
        {isError && <ErrorState error={error} onRetry={() => refetch()} />}
        {!isLoading && !isError && data?.length === 0 && (
          <EmptyState title="Sin sesiones" description="Las sesiones de login aparecerán aquí." />
        )}
        {!isLoading && !isError && data && data.length > 0 && (
          <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', overflow:'hidden', boxShadow:'0 2px 16px rgba(0,0,0,.06)' }}>
            {data.map((s) => (
              <div key={s.id}
                style={{ padding:'12px 16px', borderBottom:'1px solid rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'space-between', gap:16, transition:'background .15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='transparent'}
              >
                <div style={{ minWidth:0 }}>
                  <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{s.browser ?? s.device ?? 'Dispositivo desconocido'}</p>
                  <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>
                    {s.ip ?? 'IP desconocida'} · Inicio {formatDate(s.started_at)}
                    {s.ended_at ? ` · Fin ${formatDate(s.ended_at)}` : ''}
                  </p>
                </div>
                <Badge variant={s.ended_at ? 'secondary' : 'success'} className="shrink-0">
                  {s.ended_at ? 'Finalizada' : 'Activa'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ModulePermissionsDialog({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const { data: perms = [], isLoading } = useModulePermissions(user.id, open);
  const grant = useGrantModulePermission(user.id);
  const revoke = useRevokeModulePermission(user.id);

  const grantedModules = new Set(perms.map(p => p.module));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <ShieldCheck className="mr-2 h-3.5 w-3.5" />
          Permisos
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Permisos de módulos — {`${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username || user.id}
          </DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground mb-3">
          Solo los módulos aquí habilitados estarán disponibles para este administrador.
        </p>
        {isLoading ? (
          <ListSkeleton />
        ) : (
          <div className="space-y-2">
            {ADMIN_MODULES.map(mod => {
              const granted = grantedModules.has(mod.key);
              const isPending = grant.isPending || revoke.isPending;
              return (
                <div key={mod.key} className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors ${granted ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10' : ''}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {granted
                        ? <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
                        : <ShieldOff className="h-3.5 w-3.5 text-gray-400" />}
                      <p className="text-sm font-medium">{mod.label}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{mod.description}</p>
                  </div>
                  <button
                    disabled={isPending}
                    onClick={() => granted ? revoke.mutate(mod.key) : grant.mutate(mod.key)}
                    className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${granted
                      ? 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400'
                      : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                  >
                    {granted ? 'Revocar' : 'Dar acceso'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function UserCard({ user, isOwner }: { user: User; isOwner: boolean }) {
  const setStatus = useSetUserStatus();
  const isActive = user.status === 'ACTIVE';
  const displayName = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.username || user.email || user.id;
  const initials = [(user.first_name ?? '')[0], (user.last_name ?? '')[0]].filter(Boolean).join('').toUpperCase() || (user.username?.[0] ?? '?').toUpperCase();

  return (
    <div style={{ background:'#fff', borderRadius:16, border:'1px solid rgba(0,0,0,.06)', padding:'14px 16px', boxShadow:'0 2px 16px rgba(0,0,0,.06)', display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:16, transition:'background .15s' }}
      onMouseEnter={e => (e.currentTarget as HTMLElement).style.background='rgba(0,0,0,.025)'}
      onMouseLeave={e => (e.currentTarget as HTMLElement).style.background='#fff'}
    >
      <div style={{ display:'flex', alignItems:'flex-start', gap:12, minWidth:0 }}>
        <div style={{ width:34, height:34, borderRadius:10, background:'rgba(0,0,0,.06)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
          <span style={{ fontSize:12, fontWeight:700, color:'#1D1D1F' }}>{initials}</span>
        </div>
        <div style={{ minWidth:0 }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
            <p style={{ fontWeight:600, fontSize:13, color:'#1D1D1F', margin:0 }}>{displayName}</p>
            <Badge variant="outline">{user.role}</Badge>
            <StatusBadge status={user.status} />
          </div>
          <p style={{ fontSize:12, color:'#8FA0B0', margin:'2px 0 0' }}>{[user.email, user.phone].filter(Boolean).join(' · ') || '—'}</p>
          <p style={{ fontSize:11, color:'#8FA0B0', margin:'2px 0 0' }}>
            Último acceso {user.last_login ? formatDate(user.last_login) : 'nunca'} · Creado {formatDate(user.created_at)}
          </p>
        </div>
      </div>
      <div style={{ display:'flex', flexShrink:0, flexWrap:'wrap', alignItems:'center', gap:8 }}>
        {/* Module permissions only visible to OWNER for ADMIN users */}
        {isOwner && user.role === 'ADMIN' && <ModulePermissionsDialog user={user} />}
        <SessionsDialog user={user} />
        <Button
          size="sm"
          variant="outline"
          disabled={setStatus.isPending}
          onClick={() => setStatus.mutate({ id: user.id, status: isActive ? 'INACTIVE' : 'ACTIVE' })}
        >
          {isActive ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [roleFilter, setRoleFilter] = useState<(typeof ROLE_TABS)[number]>('ALL');
  const { data, isLoading, isError, error, refetch } = useUsers(roleFilter === 'ALL' ? undefined : roleFilter);
  const currentRole = useAuthStore(s => s.user?.role);
  const isOwner = currentRole === 'OWNER';

  return (
    <div>
      <PageHeader title="Staff & Usuarios" description="Todas las cuentas de usuario en este tenant" actions={<CreateUserDialog />} />

      <Tabs value={roleFilter} onValueChange={(v) => setRoleFilter(v as (typeof ROLE_TABS)[number])} className="mb-4">
        <TabsList>
          {ROLE_TABS.map((r) => (
            <TabsTrigger key={r} value={r}>{r}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading && <ListSkeleton />}
      {isError && <ErrorState error={error} onRetry={() => refetch()} />}
      {!isLoading && !isError && data?.length === 0 && (
        <EmptyState title="Sin usuarios" description="Las cuentas de usuario aparecerán aquí." />
      )}

      {!isLoading && !isError && data && data.length > 0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {data.map((user) => (
            <UserCard key={user.id} user={user} isOwner={isOwner} />
          ))}
        </div>
      )}
    </div>
  );
}
