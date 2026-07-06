'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import type { Role } from '@/types/auth';

interface RouteGuardProps {
  allow: Role[];
  children: React.ReactNode;
}

export function RouteGuard({ allow, children }: RouteGuardProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!token) {
      router.replace('/login');
      return;
    }
    if (role && !allow.includes(role)) {
      router.replace('/403');
    }
  }, [mounted, token, role, allow, router]);

  if (!mounted || !token) {
    return <div style={{ minHeight: '100vh', background: '#F8F6F2' }} />;
  }

  if (role && !allow.includes(role)) return null;

  return <>{children}</>;
}
