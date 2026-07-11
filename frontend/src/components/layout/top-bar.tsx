'use client';

import { Bell, LogOut, Search } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/lib/auth-store';
import { useLogout } from '@/features/auth/use-auth';
import { useNotifications } from '@/features/notifications/hooks';
import { useI18n } from '@/lib/i18n';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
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
import { LoloLogoWink } from '@/components/brand/lolo-logo';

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
  const [scrolled, setScrolled]  = useState(false);

  useEffect(() => {
    const main = document.querySelector('main');
    if (!main) return;
    const onScroll = () => setScrolled(main.scrollTop > 4);
    main.addEventListener('scroll', onScroll, { passive: true });
    return () => main.removeEventListener('scroll', onScroll);
  }, []);

  const initials = user?.sub
    ? user.sub.split('.').map(p => p[0]?.toUpperCase() ?? '').join('').slice(0, 2)
    : 'AD';

  return (
    <header
      className={`sticky top-0 z-30 flex h-[52px] shrink-0 items-center gap-3 px-5 glass${scrolled ? ' lolo-topbar-scrolled' : ''}`}
      style={{ borderBottom: '0.5px solid rgba(0,0,0,.10)', transition: 'box-shadow .2s ease, background .2s ease, backdrop-filter .2s ease' }}
    >
      {/* Mobile: LoLô logo — bigger for brand visibility */}
      <div className="lg:hidden flex items-center">
        <LoloLogoWink width={90} bg="transparent" />
      </div>

      {/* Desktop: page label */}
      {pageLabel && (
        <span
          className="hidden lg:block text-[14px] font-[600] select-none"
          style={{ color: '#1D1D1F', letterSpacing: '-0.01em' }}
        >
          {pageLabel}
        </span>
      )}

      <div className="flex-1" />

      {/* Search shortcut */}
      <button
        className="hidden lg:flex items-center gap-2 h-8 px-3 rounded-[10px] text-[12px] transition-all"
        style={{
          background: 'rgba(0,0,0,.05)',
          color: '#8FA0B0',
          border: 'none',
        }}
        title="Buscar (próximamente)"
      >
        <Search style={{ width: 12, height: 12, color: '#8FA0B0' }} />
        <span style={{ color: '#8FA0B0' }}>Buscar</span>
        <kbd
          className="ml-1 rounded-[5px] px-1 text-[10px] font-[600]"
          style={{ background: 'rgba(0,0,0,.06)', color: '#8FA0B0' }}
        >
          ⌘K
        </kbd>
      </button>

      {/* Lang toggle — desktop only */}
      <button
        onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}
        className="hidden lg:flex items-center h-8 px-2 rounded-[10px] text-[11px] transition-all hover:bg-black/5"
        style={{ color: '#8FA0B0' }}
      >
        <span style={{ fontWeight: 700, color: '#5F7488' }}>{locale.toUpperCase()}</span>
        <span className="mx-0.5 opacity-40">·</span>
        <span>{locale === 'en' ? 'ES' : 'EN'}</span>
      </button>

      {/* Notifications */}
      <motion.div
        whileTap={{ scale: 0.84 }}
        transition={{ type: 'spring', stiffness: 500, damping: 20 }}
        className="relative"
      >
        <Link
          href="/admin/notifications"
          className="relative flex h-8 w-8 items-center justify-center rounded-[10px] transition-all hover:bg-black/5"
          aria-label="Notificaciones"
        >
          <Bell style={{ width: 16, height: 16, color: '#5F7488', strokeWidth: 1.75 }} />
          {unreadCount > 0 && (
            <span
              className="absolute top-1 right-1 flex h-[14px] w-[14px] items-center justify-center rounded-full text-[9px] font-[700] text-white leading-none"
              style={{ background: '#E07A5F', border: '1.5px solid white' }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
      </motion.div>

      {/* User dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <motion.button
            className="flex h-8 w-8 items-center justify-center rounded-[10px] text-[11px] font-[700] text-white hover:opacity-90"
            style={{ background: '#1D1D1F' }}
            whileTap={{ scale: 0.88 }}
            transition={{ type: 'spring', stiffness: 500, damping: 20 }}
            aria-label="Cuenta"
          >
            {initials}
          </motion.button>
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
