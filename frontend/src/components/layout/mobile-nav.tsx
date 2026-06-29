'use client';

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { getAdminNavGroups } from './nav-config';
import { LoloLogo } from '@/components/brand/lolo-logo';

interface MobileNavProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileNav({ open, onOpenChange }: MobileNavProps) {
  const pathname  = usePathname();
  const navGroups = getAdminNavGroups();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-64 p-0" style={{ background: '#1F3A5F' }}>
        <SheetHeader className="h-[52px] flex-row items-center px-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <SheetTitle>
            <LoloLogo width={72} mono color="#FFFFFF" />
          </SheetTitle>
        </SheetHeader>
        <nav className="overflow-y-auto py-3 px-2 space-y-3">
          {navGroups.map(group => (
            <div key={group.label}>
              <p className="px-2.5 pb-1 text-[10px] font-[700] uppercase tracking-[0.08em]"
                 style={{ color: 'rgba(255,255,255,0.28)' }}>
                {group.label}
              </p>
              <div className="flex flex-col gap-0.5">
                {group.items.map(item => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.Icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => onOpenChange(false)}
                      className={cn(
                        'flex items-center gap-2.5 h-8 px-2.5 rounded-lg transition-colors text-[12.5px] font-[500]',
                        active ? 'text-white' : 'text-white/55 hover:text-white/90',
                      )}
                      style={active ? { background: 'rgba(91,170,157,0.18)' } : undefined}
                    >
                      <Icon style={{ width: 14, height: 14, color: active ? '#5BAA9D' : 'inherit', strokeWidth: 1.7 }} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
