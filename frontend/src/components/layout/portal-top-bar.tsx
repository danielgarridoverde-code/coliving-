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
    // El contenedor que hace scroll es la ventana (main crece con el contenido),
    // así que el separador de la barra debe reaccionar a window.scrollY.
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isMainTab = MAIN_TABS.some(t => pathname === t);
  const isDashboard = pathname === '/portal/dashboard';

  return (
    <header
      className="sticky top-0 z-40 flex h-[52px] items-center justify-between px-5 safe-top"
      style={{
        background: 'rgba(255,255,255,.82)',
        backdropFilter: 'saturate(180%) blur(20px)',
        WebkitBackdropFilter: 'saturate(180%) blur(20px)',
        borderBottom: scrolled ? '1px solid rgba(0,0,0,.08)' : '1px solid transparent',
        transition: 'border-color .25s ease',
      }}
    >
      {/* Left: logo on main tabs, back button on sub-pages */}
      {isMainTab ? (
        <div className="select-none">
          <LoloLogoWink width={100} dark={false} bg="transparent" />
        </div>
      ) : (
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 h-11 -ml-1 pr-2"
          style={{ color: ICON_COLORS.active, fontSize: '15px', fontWeight: 500, minWidth: 44 }}
          aria-label={locale === 'en' ? 'Back' : 'Volver'}
        >
          <ChevronLeft size={20} strokeWidth={SW} color={ICON_COLORS.active} />
          <span>{locale === 'en' ? 'Back' : 'Volver'}</span>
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
            color: ICON_COLORS.secondary,
          }}>
            {locale === 'en' ? 'ES' : 'EN'}
          </span>
        </button>

        <Link
          href="/portal/notifications"
          aria-label="Notificaciones"
          className="relative flex items-center justify-center w-11 h-11 rounded-xl transition-colors"
        >
          <Bell size={22} strokeWidth={SW} color={ICON_COLORS.primary} fill="none" />
          {unreadCount > 0 && (
            <span
              className="absolute top-1 right-1 flex items-center justify-center rounded-full text-white leading-none"
              style={{ minWidth: 17, height: 17, padding: '0 4px', fontSize: 10, fontWeight: 700, background: '#FF3B30', border: '2px solid #fff', boxSizing: 'border-box' }}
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
          <LogOut size={20} strokeWidth={SW} color={ICON_COLORS.secondary} fill="none" />
        </button>
      </div>
    </header>
  );
}
