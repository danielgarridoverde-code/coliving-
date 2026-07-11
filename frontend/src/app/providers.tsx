'use client';

import { MotionConfig } from 'framer-motion';
import { QueryProvider } from '@/lib/query-provider';
import { I18nProvider } from '@/lib/i18n';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      <QueryProvider>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </QueryProvider>
    </I18nProvider>
  );
}
