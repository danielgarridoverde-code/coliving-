'use client';

import { AdminSidebar } from './admin-sidebar';
import { AdminTopBar } from './top-bar';

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', fontFamily: "'Poppins', sans-serif" }}>
      {/* Sidebar — fija 220px, igual al demo */}
      <AdminSidebar />

      {/* Main */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#F7F3EF' }}>
        <AdminTopBar />
        <main style={{ flex: 1, overflowY: 'auto', padding: '18px 20px', scrollbarWidth: 'thin', scrollbarColor: '#B0C0CC transparent' }}>
          {children}
        </main>
      </div>
    </div>
  );
}
