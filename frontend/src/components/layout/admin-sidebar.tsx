'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLogout } from '@/features/auth/use-auth';
import { useAuthStore } from '@/lib/auth-store';
import { getAdminNavGroups } from './nav-config';
import { LoloLogo } from '@/components/brand/lolo-logo';

const NAVY = '#1F3A5F';
const TEAL = '#5BAA9D';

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
      width: 220, minWidth: 220, height: '100vh',
      background: NAVY, display: 'flex', flexDirection: 'column',
      flexShrink: 0, fontFamily: "'Poppins', sans-serif",
      position: 'sticky', top: 0, zIndex: 20,
    }}>
      {/* Logo */}
      <div style={{
        height: 52, display: 'flex', alignItems: 'center',
        padding: '0 14px', borderBottom: '1px solid rgba(255,255,255,.07)',
        flexShrink: 0,
      }}>
        <LoloLogo width={80} dark />
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '10px 8px', scrollbarWidth: 'none' }}>
        {navGroups.map(group => (
          <div key={group.label} style={{ marginBottom: 18 }}>
            <p style={{
              fontSize: 9.5, fontWeight: 700, letterSpacing: '.1em',
              textTransform: 'uppercase', color: 'rgba(255,255,255,.25)',
              padding: '0 10px 5px', margin: 0,
            }}>{group.label}</p>
            {group.items.map(item => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              const Icon = item.Icon;
              return (
                <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 9,
                    padding: '7px 10px', borderRadius: 9, cursor: 'pointer',
                    color: active ? '#fff' : 'rgba(255,255,255,.5)',
                    fontSize: 12.5, fontWeight: 500,
                    background: active ? 'rgba(91,170,157,.18)' : 'transparent',
                    transition: 'all .12s',
                    marginBottom: 1,
                  }}
                    onMouseEnter={e => { if (!active) { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,.85)'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,.06)'; } }}
                    onMouseLeave={e => { if (!active) { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,.5)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; } }}
                  >
                    <Icon style={{ color: active ? TEAL : 'inherit' }} />
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User */}
      <div style={{
        padding: '10px', borderTop: '1px solid rgba(255,255,255,.07)',
        display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0,
      }}>
        <div style={{
          width: 28, height: 28, background: 'rgba(91,170,157,.25)',
          borderRadius: 7, display: 'flex', alignItems: 'center',
          justifyContent: 'center', fontSize: 10, fontWeight: 700,
          color: '#fff', flexShrink: 0,
        }}>{initials}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 11.5, fontWeight: 500, color: 'rgba(255,255,255,.75)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user?.sub ?? 'Admin'}
          </p>
          <p style={{ fontSize: 10, color: 'rgba(255,255,255,.3)', margin: 0 }}>{user?.role}</p>
        </div>
        <button onClick={() => logout.mutate()} title="Cerrar sesión"
          style={{ width: 28, height: 28, border: 'none', background: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 7, color: 'rgba(255,255,255,.4)', padding: 0 }}
          onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,.08)'}
          onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'none'}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
        </button>
      </div>
    </aside>
  );
}
