'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import { getResidentNavItems } from './nav-config';

/** Bottom tab bar on mobile, top tab bar on desktop — per the resident portal spec. */
export function ResidentTabBar() {
  const pathname = usePathname();
  const { t } = useI18n();
  const residentNavItems = getResidentNavItems();

  return (
    <nav
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 flex border-t bg-background',
        'lg:static lg:border-b lg:border-t-0',
      )}
    >
      <div className="container flex w-full justify-between lg:justify-start lg:gap-6">
        {residentNavItems.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.Icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium lg:flex-none lg:flex-row lg:gap-2 lg:py-3',
                active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
