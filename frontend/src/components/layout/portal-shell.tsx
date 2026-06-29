import { PortalTopBar } from './portal-top-bar';
import { PortalBottomNav } from './portal-bottom-nav';

export function PortalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-lolo-beige">
      <PortalTopBar />
      <main className="flex-1 pb-[calc(49px+env(safe-area-inset-bottom,0px))]">
        {children}
      </main>
      <PortalBottomNav />
    </div>
  );
}
