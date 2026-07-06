import { PageTransition } from '@/components/motion/page-transition';

export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-2xl py-10">
        <PageTransition>
          {children}
        </PageTransition>
      </div>
    </div>
  );
}
