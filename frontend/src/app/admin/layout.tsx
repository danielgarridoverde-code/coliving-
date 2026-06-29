import { RouteGuard } from '@/components/auth/route-guard';
import { AdminShell } from '@/components/layout/admin-shell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RouteGuard allow={['ADMIN', 'OWNER']}>
      <AdminShell>{children}</AdminShell>
    </RouteGuard>
  );
}
