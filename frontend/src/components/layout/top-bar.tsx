'use client';

import { Bell, Menu, LogOut, User, Search } from 'lucide-react';
import { useAuthStore } from '@/lib/auth-store';
import { useLogout } from '@/features/auth/use-auth';
import { useNotifications } from '@/features/notifications/hooks';
import { useI18n } from '@/lib/i18n';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getAdminNavGroups } from './nav-config';

function usePageLabel(): string {
  const pathname = usePathname();
  const groups = getAdminNavGroups();
  for (const g of groups) {
    for (const item of g.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return item.label;
    }
  }
  return '';
}

interface AdminTopBarProps {
  onMenuClick?: () => void;
}

export function AdminTopBar({ onMenuClick }: AdminTopBarProps) {
  const user         = useAuthStore(s => s.user);
  const logout       = useLogout();
  const { locale, setLocale } = useI18n();
  const { data: unread } = useNotifications('UNREAD');
  const unreadCount  = unread?.length ?? 0;
  const pageLabel    = usePageLabel();

  const initials = user?.sub
    ? user.sub.split('.').map(p => p[0]?.toUpperCase() ?? '').join('').slice(0, 2)
    : 'AD';

  return (
    <header
      className="sticky top-0 z-30 flex h-[44px] shrink-0 items-center gap-3 px-4 bg-white"
      style={{ borderBottom: '1px solid rgba(31,58,95,0.07)' }}
    >
      {/* Mobile menu */}
      {onMenuClick && (
        <button
          onClick={onMenuClick}
          className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg hover:bg-lolo-beige transition-colors"
          aria-label="Menú"
        >
          <Menu className="h-4 w-4" style={{ color: '#1F3A5F' }} />
        </button>
      )}

      {/* Page label / breadcrumb */}
      {pageLabel && (
        <span
          className="hidden lg:block text-[13px] font-[600] select-none"
          style={{ color: '#1F3A5F' }}
        >
          {pageLabel}
        </span>
      )}

      <div className="flex-1" />

      {/* Search shortcut */}
      <button
        className="hidden lg:flex items-center gap-2 h-7 px-3 rounded-lg text-[12px] transition-colors"
        style={{
          background: 'rgba(31,58,95,0.05)',
          color: '#8FA0B0',
          border: '1px solid rgba(31,58,95,0.08)',
        }}
        title="Buscar (próximamente)"
      >
        <Search style={{ width: 12, height: 12 }} />
        <span>Buscar</span>
        <kbd
          className="ml-1 rounded px-1 text-[10px] font-[600]"
          style={{ background: 'rgba(31,58,95,0.08)', color: '#8FA0B0' }}
        >
          ⌘K
        </kbd>
      </button>

      {/* Lang toggle */}
      <button
        onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}
        className="flex items-center h-7 px-2 rounded-lg text-[11px] transition-colors hover:bg-lolo-beige"
        style={{ color: '#8FA0B0' }}
      >
        <span style={{ fontWeight: 700, color: '#5A6A7A' }}>{locale.toUpperCase()}</span>
        <span className="mx-0.5">·</span>
        <span>{locale === 'en' ? 'ES' : 'EN'}</span>
      </button>

      {/* Notifications */}
      <Link
        href="/admin/notifications"
        className="relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-lolo-beige"
        aria-label="Notificaciones"
      >
        <Bell style={{ width: 15, height: 15, color: '#5A6A7A', strokeWidth: 1.7 }} />
        {unreadCount > 0 && (
          <span
            className="absolute top-1 right-1 flex h-[14px] w-[14px] items-center justify-center rounded-full text-[9px] font-[700] text-white leading-none"
            style={{ background: '#E07A5F', border: '1.5px solid white' }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Link>

      {/* User dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-[700] text-white transition-opacity hover:opacity-80"
            style={{ background: '#1F3A5F' }}
            aria-label="Cuenta"
          >
            {initials}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel className="py-1.5">
            <p className="text-[12px] font-[600] text-lolo-navy truncate">{user?.sub ?? 'Admin'}</p>
            <p className="text-[11px] text-muted-foreground leading-none mt-0.5">{user?.role}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => logout.mutate()}
            className="text-[12px] cursor-pointer"
            style={{ color: '#E07A5F' }}
          >
            <LogOut className="mr-2 h-3.5 w-3.5" />
            Cerrar sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

/* Legacy export for backward compat */
export function TopBar({ onMenuClick }: { title?: string; onMenuClick?: () => void }) {
  return <AdminTopBar onMenuClick={onMenuClick} />;
}
