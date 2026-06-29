'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, CreditCard, LayoutGrid, MessageCircle, UserCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';
import { ICON_COLORS } from '@/components/brand/app-icon';

// SF Symbol equivalents (lucide-react, strokeWidth=1.75)
// house → Home | creditcard → CreditCard | square.grid.2x2 → LayoutGrid
// message → MessageCircle | person.circle → UserCircle

const SW_NORMAL  = 1.75;  // SF Regular — estado inactivo
const SW_ACTIVE  = 2.25;  // SF Medium  — estado activo (solo cambia grosor, no fill)

export function PortalBottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  const tabs = [
    { label: t('nav.portal.home'),    href: '/portal/dashboard', Icon: Home },
    { label: t('nav.items.payments'), href: '/portal/payments',  Icon: CreditCard },
    { label: 'Áreas',                  href: '/portal/resources', Icon: LayoutGrid },
    { label: t('nav.items.tickets'),  href: '/portal/tickets',   Icon: MessageCircle },
    { label: t('nav.portal.profile'), href: '/portal/profile',   Icon: UserCircle },
  ] as const;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 safe-bottom"
      style={{
        background: 'rgba(255,255,255,0.96)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        borderTop: '0.5px solid rgba(31,58,95,0.08)',
      }}
    >
      <div className="flex h-[52px]">
        {tabs.map(({ label, href, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          const color  = active ? ICON_COLORS.active : ICON_COLORS.secondary;
          const sw     = active ? SW_ACTIVE : SW_NORMAL;

          return (
            <Link
              key={href}
              href={href}
              className="flex flex-1 flex-col items-center justify-center gap-[3px] select-none"
              aria-label={label}
              style={{ minHeight: 44 }}
            >
              <motion.div
                whileTap={{ scale: 0.80 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                className="flex flex-col items-center gap-[3px]"
              >
                {active && (
                  <motion.div
                    layoutId="portal-nav-pill"
                    className="absolute top-0 w-7 h-[2.5px] rounded-full"
                    style={{ background: ICON_COLORS.active }}
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon
                  size={24}
                  strokeWidth={sw}
                  color={color}
                  fill="none"
                />
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: active ? 600 : 400,
                    color,
                    lineHeight: 1,
                    fontFamily: 'Poppins, sans-serif',
                  }}
                >
                  {label}
                </span>
              </motion.div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
