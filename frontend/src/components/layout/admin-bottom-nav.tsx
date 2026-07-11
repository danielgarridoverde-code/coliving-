'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, Users, MessageCircle, CreditCard, MoreHorizontal, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ICON_COLORS } from '@/components/brand/app-icon';
import { getAdminNavGroups } from './nav-config';

const SW_NORMAL = 1.75;
const SW_ACTIVE = 2.25;
const BLUE = '#0071E3';

const PRIMARY_TABS = [
  { label: 'Inicio',   href: '/admin/dashboard',          Icon: LayoutGrid,    match: ['/admin/dashboard', '/admin/analytics'] },
  { label: 'CRM',      href: '/admin/prospects',           Icon: Users,         match: ['/admin/prospects', '/admin/residents', '/admin/entrevistas', '/admin/evaluations', '/admin/waitlist'] },
  { label: 'Tickets',  href: '/admin/operations/tickets',  Icon: MessageCircle, match: ['/admin/operations'] },
  { label: 'Finanzas', href: '/admin/finance/payments',    Icon: CreditCard,    match: ['/admin/finance', '/admin/contracts'] },
] as const;

function isAnyMatch(pathname: string, matches: readonly string[]) {
  return matches.some(m => pathname === m || pathname.startsWith(m + '/'));
}

export function AdminBottomNav() {
  const pathname  = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const navGroups = getAdminNavGroups();

  return (
    <>
      {/* ── Bottom Tab Bar ─────────────────────────────── */}
      <nav
        className="lg:hidden fixed inset-x-0 bottom-0 z-40"
        style={{
          background: 'rgba(255,255,255,0.96)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          borderTop: '0.5px solid rgba(0,0,0,0.08)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="flex h-[56px]">
          {PRIMARY_TABS.map(({ label, href, Icon, match }) => {
            const active = isAnyMatch(pathname, match);
            const color  = active ? BLUE : ICON_COLORS.secondary;
            const sw     = active ? SW_ACTIVE : SW_NORMAL;
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-1 flex-col items-center justify-center gap-[3px] select-none relative"
                aria-label={label}
              >
                <motion.div
                  whileTap={{ scale: 0.82 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                  className="flex flex-col items-center gap-[3px]"
                >
                  {active && (
                    <motion.div
                      layoutId="admin-nav-indicator"
                      className="absolute top-0 w-7 h-[2.5px] rounded-full"
                      style={{ background: BLUE }}
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Icon size={22} strokeWidth={sw} color={color} fill="none" />
                  <span style={{ fontSize: 10, fontWeight: active ? 600 : 400, color, lineHeight: 1 }}>
                    {label}
                  </span>
                </motion.div>
              </Link>
            );
          })}

          {/* Más */}
          <button
            onClick={() => setMoreOpen(true)}
            className="flex flex-1 flex-col items-center justify-center gap-[3px] select-none border-none bg-transparent"
            aria-label="Más opciones"
          >
            <motion.div
              whileTap={{ scale: 0.82 }}
              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
              className="flex flex-col items-center gap-[3px]"
            >
              <MoreHorizontal size={22} strokeWidth={SW_NORMAL} color={ICON_COLORS.secondary} fill="none" />
              <span style={{ fontSize: 10, fontWeight: 400, color: ICON_COLORS.secondary, lineHeight: 1 }}>Más</span>
            </motion.div>
          </button>
        </div>
      </nav>

      {/* ── "Más" Bottom Sheet ─────────────────────────── */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              className="lg:hidden fixed inset-0 z-50"
              style={{ background: 'rgba(0,0,0,0.4)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMoreOpen(false)}
            />

            <motion.div
              className="lg:hidden fixed inset-x-0 bottom-0 z-50 overflow-hidden"
              style={{ background: '#FFFFFF', borderRadius: '22px 22px 0 0', maxHeight: '74vh' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            >
              {/* Handle */}
              <div style={{ padding: '12px 20px 0', display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(0,0,0,0.14)' }} />
              </div>

              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 20px 12px', borderBottom: '0.5px solid rgba(0,0,0,0.08)' }}>
                <span style={{ fontSize: 17, fontWeight: 700, color: '#1D1D1F', letterSpacing: '-0.3px' }}>
                  Menú completo
                </span>
                <button
                  onClick={() => setMoreOpen(false)}
                  style={{ width: 28, height: 28, borderRadius: 14, background: 'rgba(0,0,0,0.07)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
                >
                  <X size={14} color="#1D1D1F" strokeWidth={2.2} />
                </button>
              </div>

              {/* Nav Grid */}
              <div style={{ overflowY: 'auto', padding: '14px 20px', paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}>
                {navGroups.map(group => (
                  <div key={group.label} style={{ marginBottom: 20 }}>
                    <p style={{
                      fontSize: 10, fontWeight: 700, letterSpacing: '.10em',
                      textTransform: 'uppercase', color: 'rgba(0,0,0,0.32)',
                      marginBottom: 8, margin: '0 0 8px',
                    }}>
                      {group.label}
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
                      {group.items.map(item => {
                        const active = pathname === item.href || pathname.startsWith(item.href + '/');
                        const Icon = item.Icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMoreOpen(false)}
                            style={{ textDecoration: 'none' }}
                          >
                            <motion.div
                              whileTap={{ scale: 0.96 }}
                              transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                              style={{
                                display: 'flex', alignItems: 'center', gap: 10,
                                padding: '10px 12px', borderRadius: 12,
                                background: active ? 'rgba(0,113,227,0.07)' : 'rgba(0,0,0,0.03)',
                                border: `1px solid ${active ? 'rgba(0,113,227,0.18)' : 'rgba(0,0,0,0.06)'}`,
                              }}
                            >
                              <div style={{
                                width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                                background: active ? 'rgba(0,113,227,0.10)' : 'rgba(0,0,0,0.05)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                              }}>
                                <Icon style={{ width: 15, height: 15, color: active ? BLUE : '#5F7488', strokeWidth: 1.75 }} />
                              </div>
                              <span style={{
                                fontSize: 12.5, fontWeight: active ? 600 : 500,
                                color: active ? BLUE : '#1D1D1F', lineHeight: 1.25,
                              }}>
                                {item.label}
                              </span>
                            </motion.div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
