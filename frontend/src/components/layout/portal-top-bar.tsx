'use client';

import { Bell, LogOut, ChevronLeft, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLogout } from '@/features/auth/use-auth';
import { useNotifications } from '@/features/notifications/hooks';
import { useI18n } from '@/lib/i18n';
import { LoloLogo } from '@/components/brand/lolo-logo';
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

  const isMainTab = MAIN_TABS.some(t => pathname === t);

  return (
    <header
      className="sticky top-0 z-40 flex h-[56px] items-center justify-between px-5 bg-white safe-top"
      style={{ boxShadow: '0px 1px 0px rgba(31,58,95,0.06)' }}
    >
      {/* Left: logo on main tabs, back button on sub-pages */}
      {isMainTab ? (
        <div className="select-none">
          <LoloLogo width={72} />
        </div>
      ) : (
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 h-11 -ml-1 pr-2"
          style={{ color: ICON_COLORS.active, fontSize: '15px', fontWeight: 500, minWidth: 44 }}
          aria-label="Volver"
        >
          <ChevronLeft size={20} strokeWidth={SW} color={ICON_COLORS.active} />
          <span style={{ fontFamily: 'Poppins, sans-serif' }}>Volver</span>
        </button>
      )}

      {/* Right: lang toggle + bell + messages */}
      <div className="flex items-center gap-0.5">
        <button
          onClick={() => setLocale(locale === 'en' ? 'es' : 'en')}
          className="flex items-center gap-0.5 h-11 w-11 justify-center rounded-xl hover:bg-lolo-beige-dark transition-colors"
          aria-label="Switch language"
        >
          <span style={{ fontSize: '11px', fontWeight: 600, color: ICON_COLORS.secondary, fontFamily: 'Poppins, sans-serif' }}>
            {locale === 'en' ? 'ES' : 'EN'}
          </span>
        </button>

        <Link
          href="/portal/notifications"
          aria-label="Notificaciones"
          className="relative flex items-center justify-center w-11 h-11 rounded-xl hover:bg-lolo-beige-dark transition-colors"
        >
          <Bell size={22} strokeWidth={SW} color={ICON_COLORS.primary} fill="none" />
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
          className="flex items-center justify-center w-11 h-11 rounded-xl hover:bg-lolo-terra-bg transition-colors"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut size={20} strokeWidth={SW} color={ICON_COLORS.warning} fill="none" />
        </button>
      </div>
    </header>
  );
}
