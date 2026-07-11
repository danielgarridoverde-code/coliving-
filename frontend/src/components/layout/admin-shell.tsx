'use client';

import { AdminSidebar } from './admin-sidebar';
import { AdminTopBar } from './top-bar';
import { AdminBottomNav } from './admin-bottom-nav';
import { PageTransition } from '@/components/motion/page-transition';

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', height: '100dvh', overflow: 'hidden' }}>
      {/* Desktop sidebar */}
      <div className="hidden lg:flex" style={{ flexShrink: 0 }}>
        <AdminSidebar />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#FAFAFA' }}>
        <AdminTopBar />
        <main
          style={{ flex: 1, overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'rgba(0,0,0,.15) transparent' }}
          className="p-4 sm:p-6 lg:!p-[22px_24px] pb-[80px] lg:!pb-[22px]"
        >
          <PageTransition style={{ minHeight: '100%' }}>
            {children}
          </PageTransition>
        </main>
      </div>

      {/* Mobile bottom nav (lg:hidden inside component) */}
      <AdminBottomNav />
    </div>
  );
}
