import { RouteGuard } from '@/components/auth/route-guard';
import { PortalShell } from '@/components/layout/portal-shell';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <RouteGuard allow={['RESIDENT']}>
      <PortalShell>{children}</PortalShell>
    </RouteGuard>
  );
}
