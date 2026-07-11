import { PortalTopBar } from './portal-top-bar';
import { PortalBottomNav } from './portal-bottom-nav';
import { PageTransition } from '@/components/motion/page-transition';

export function PortalShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="flex flex-col"
      style={{
        background: '#F8F6F2',
        minHeight: '100dvh',
        maxWidth: '100vw',
        overflowX: 'hidden',
      }}
    >
      <PortalTopBar />
      <main
        className="flex-1"
        style={{
          paddingBottom: 'calc(52px + env(safe-area-inset-bottom, 16px))',
          overflowX: 'hidden',
        }}
      >
        <PageTransition>
          {children}
        </PageTransition>
      </main>
      <PortalBottomNav />
    </div>
  );
}
