'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLogout } from '@/features/auth/use-auth';
import { useAuthStore } from '@/lib/auth-store';
import { getAdminNavGroups } from './nav-config';
import { LoloLogoWink } from '@/components/brand/lolo-logo';
import { LogOut } from 'lucide-react';

export function AdminSidebar() {
  const pathname  = usePathname();
  const logout    = useLogout();
  const user      = useAuthStore(s => s.user);
  const navGroups = getAdminNavGroups();

  const initials = user?.sub
    ? user.sub.split('.').map((p: string) => p[0]?.toUpperCase() ?? '').join('').slice(0, 2)
    : 'AD';

  return (
    <aside style={{
      width: 228, minWidth: 228, height: '100vh',
      background: '#FFFFFF',
      display: 'flex', flexDirection: 'column',
      flexShrink: 0,
      position: 'sticky', top: 0, zIndex: 20,
      borderRight: '1px solid rgba(0,0,0,.07)',
    }}>
      {/* Logo */}
      <div style={{
        padding: '20px',
        borderBottom: '1px solid rgba(0,0,0,.06)',
        background: '#FFFFFF',
        flexShrink: 0,
        display: 'flex',
        justifyContent: 'center',
      }}>
        <LoloLogoWink width={150} bg="#FFFFFF" />
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '16px 8px', scrollbarWidth: 'none' }}>
        {navGroups.map(group => (
          <div key={group.label} style={{ marginBottom: 24 }}>
            <p style={{
              fontSize: 9.5, fontWeight: 700, letterSpacing: '.14em',
              textTransform: 'uppercase', color: 'rgba(0,0,0,.35)',
              padding: '0 12px 8px', margin: 0,
            }}>{group.label}</p>
            {group.items.map(item => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              const Icon = item.Icon;
              return (
                <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 9,
                    padding: '8px 12px', borderRadius: 10, cursor: 'pointer',
                    color: active ? '#1D1D1F' : 'rgba(0,0,0,.5)',
                    fontSize: 13, fontWeight: active ? 600 : 400,
                    background: active ? 'rgba(0,0,0,.05)' : 'transparent',
                    borderLeft: active ? '3px solid #1D1D1F' : '3px solid transparent',
                    transition: 'all .15s cubic-bezier(.25,.46,.45,.94)',
                    marginBottom: 2,
                    letterSpacing: active ? '-.01em' : '0',
                  }}
                    onMouseEnter={e => {
                      if (!active) {
                        const el = e.currentTarget as HTMLElement;
                        el.style.color = 'rgba(0,0,0,.75)';
                        el.style.background = 'rgba(0,0,0,.03)';
                      }
                    }}
                    onMouseLeave={e => {
                      if (!active) {
                        const el = e.currentTarget as HTMLElement;
                        el.style.color = 'rgba(0,0,0,.5)';
                        el.style.background = 'transparent';
                      }
                    }}
                  >
                    <Icon style={{ color: active ? '#1D1D1F' : 'rgba(0,0,0,.4)', flexShrink: 0, width: 15, height: 15 }} />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div style={{
        padding: '14px 16px',
        borderTop: '1px solid rgba(0,0,0,.06)',
        display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0,
        background: 'rgba(0,0,0,.02)',
      }}>
        <div style={{
          width: 32, height: 32,
          background: '#1D1D1F',
          borderRadius: 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0,
        }}>{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: '#1D1D1F', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user?.sub ?? 'Admin'}
          </p>
          <p style={{ fontSize: 10, color: 'rgba(0,0,0,.35)', margin: 0, fontWeight: 500, letterSpacing: '.04em' }}>
            {user?.role}
          </p>
        </div>
        <button
          onClick={() => logout.mutate()}
          title="Cerrar sesión"
          style={{ width: 30, height: 30, border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, color: 'rgba(0,0,0,.3)', padding: 0, transition: 'all .15s ease', flexShrink: 0 }}
          onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'rgba(0,0,0,.06)'; el.style.color = 'rgba(0,0,0,.65)'; }}
          onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.background = 'none'; el.style.color = 'rgba(0,0,0,.3)'; }}
        >
          <LogOut size={14} strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  );
}
