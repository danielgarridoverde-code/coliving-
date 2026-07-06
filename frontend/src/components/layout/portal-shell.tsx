import { PortalTopBar } from './portal-top-bar';
import { PortalBottomNav } from './portal-bottom-nav';
import { PageTransition } from '@/components/motion/page-transition';

export function PortalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col" style={{ background: '#F8F6F2' }}>
      <PortalTopBar />
      <main className="flex-1 pb-[calc(49px+env(safe-area-inset-bottom,0px))]">
        <PageTransition>
          {children}
        </PageTransition>
      </main>
      <PortalBottomNav />
    </div>
  );
}
