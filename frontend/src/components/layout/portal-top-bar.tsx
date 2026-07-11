'use client';

import { Bell, LogOut, ChevronLeft, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useLogout } from '@/features/auth/use-auth';
import { useNotifications } from '@/features/notifications/hooks';
import { useI18n } from '@/lib/i18n';
import { LoloLogoWink } from '@/components/brand/lolo-logo';
import { ICON_COLORS } from '@/components/brand/app-icon';

const SW = 1.75; // SF Regular — consistente en toda la app

const MAIN_TABS = [
  '/portal/dashboard',
  '/portal/payments',
  '/portal/resources',
  '/portal/tickets',
  '/portal/profile',
];

export function PortalTopBar() {
  const logout = useLogout();
  const { locale, setLocale } = useI18n();
  const { data: unread } = useNotifications('UNREAD');
  const unreadCount = unread?.length ?? 0;
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const el = document.querySelector('main');
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 6);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const isMainTab = MAIN_TABS.some(t => pathname === t);
  const isDashboard = pathname === '/portal/dashboard';

  return (
    <header
      className="sticky top-0 z-40 flex h-[52px] items-center justify-between px-5 safe-top"
      style={{
        background: isDashboard && !scrolled ? 'transparent' : 'rgba(255,255,255,.82)',
        backdropFilter: isDashboard && !scrolled ? 'none' : 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: isDashboard && !scrolled ? 'none' : 'saturate(180%) blur(20px)',
        borderBottom: isDashboard && !scrolled ? 'none' : '1px solid rgba(0,0,0,.08)',
        transition: 'background .25s ease, backdrop-filter .25s ease, border-color .25s ease',
      }}
    >
      {/* Left: logo on main tabs, back button on sub-pages */}
      {isMainTab ? (
        <div className="select-none">
          <LoloLogoWink width={100} dark={isDashboard && !scrolled} bg={isDashboard && !scrolled ? 'transparent' : '#FFFFFF'} />
        </div>
      ) : (
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 h-11 -ml-1 pr-2"
          style={{ color: ICON_COLORS.active, fontSize: '15px', fontWeight: 500, minWidth: 44 }}
          aria-label="Volver"
        >
          <ChevronLeft size={20} strokeWidth={SW} color={ICON_COLORS.active} />
          <span>Volver</span>
        </button>
      )}

      {/* Right: lang toggle + bell + logout */}
      <div className="flex items-center gap-0.5">
        <button
          onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}
          className="flex items-center gap-0.5 h-11 w-11 justify-center rounded-xl transition-colors"
          aria-label="Switch language"
        >
          <span style={{
            fontSize: '11px', fontWeight: 600,
            color: isDashboard ? 'rgba(255,255,255,0.7)' : ICON_COLORS.secondary,
          }}>
            {locale === 'en' ? 'ES' : 'EN'}
          </span>
        </button>

        <Link
          href="/portal/notifications"
          aria-label="Notificaciones"
          className="relative flex items-center justify-center w-11 h-11 rounded-xl transition-colors"
        >
          <Bell size={22} strokeWidth={SW} color={isDashboard ? 'rgba(255,255,255,0.85)' : ICON_COLORS.primary} fill="none" />
          {unreadCount > 0 && (
            <span
              className="absolute top-1.5 right-1.5 flex h-[16px] w-[16px] items-center justify-center rounded-full text-[9px] font-[700] text-white leading-none"
              style={{ background: ICON_COLORS.warning, border: '1.5px solid white' }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <button
          onClick={() => logout.mutate()}
          className="flex items-center justify-center w-11 h-11 rounded-xl transition-colors"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut size={20} strokeWidth={SW} color={isDashboard ? 'rgba(255,255,255,0.65)' : ICON_COLORS.warning} fill="none" />
        </button>
      </div>
    </header>
  );
}
