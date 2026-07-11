'use client';

import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px', minHeight: '300px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={40} strokeWidth={1.5} color="#C7C7CC" style={{ marginBottom: 20 }} />
      <h3 style={{ fontSize: 15, fontWeight: 600, color: '#1D1D1F', margin: '0 0 8px' }}>
        {title}
      </h3>
      <p style={{ fontSize: 13, color: '#8E8E93', margin: '0 0 24px', maxWidth: 300, lineHeight: 1.5 }}>
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          style={{
            height: 44,
            paddingLeft: 20,
            paddingRight: 20,
            borderRadius: 12,
            background: '#0071E3',
            color: '#fff',
            fontSize: 15,
            fontWeight: 600,
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
