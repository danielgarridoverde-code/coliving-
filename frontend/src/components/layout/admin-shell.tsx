'use client';

import { AdminSidebar } from './admin-sidebar';
import { AdminTopBar } from './top-bar';
import { PageTransition } from '@/components/motion/page-transition';

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <AdminSidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#FAFAFA' }}>
        <AdminTopBar />
        <main
          style={{ flex: 1, overflowY: 'auto', padding: '22px 24px', scrollbarWidth: 'thin', scrollbarColor: 'rgba(0,0,0,.15) transparent' }}
        >
          <PageTransition style={{ minHeight: '100%' }}>
            {children}
          </PageTransition>
        </main>
      </div>
    </div>
  );
}
