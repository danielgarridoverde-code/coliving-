import type { FC, SVGProps } from 'react';

// SVG icon components que coinciden EXACTAMENTE con el demo lolo-admin.html
const icon = (d: string): FC<{ style?: React.CSSProperties }> =>
  function Icon({ style }) {
    return (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
        style={style}>
        <path d={d} />
      </svg>
    );
  };

// Estos son los SVGs exactos del demo
export const Icons = {
  dashboard:    () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
    </svg>
  ),
  propiedades:  () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  ),
  residentes:   () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  prospectos:   () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
      <line x1="12" y1="11" x2="12" y2="15"/><line x1="10" y1="13" x2="14" y2="13"/>
    </svg>
  ),
  entrevistas:  () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
      <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
      <line x1="3" y1="10" x2="21" y2="10"/>
      <line x1="12" y1="14" x2="12" y2="18"/><line x1="10" y1="16" x2="14" y2="16"/>
    </svg>
  ),
  tickets:      () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  mantenimiento:() => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  ),
  areas:        () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><rect x="9" y="13" width="6" height="8"/>
    </svg>
  ),
  pagos:        () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
    </svg>
  ),
  gastos:       () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  visitas:      () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  resumen:      () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10"/>
      <line x1="12" y1="20" x2="12" y2="4"/>
      <line x1="6"  y1="20" x2="6"  y2="14"/>
    </svg>
  ),
  contratos:    () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>
  ),
  deposito:     () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
      <path d="M9 12l2 2 4-4"/>
    </svg>
  ),
  config:       () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
      <circle cx="12" cy="12" r="3"/>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  ),
};

export interface NavItem {
  label: string;
  href: string;
  Icon: FC<{ style?: React.CSSProperties; className?: string }>;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// Exactamente igual al demo lolo-admin.html — ni más, ni menos
export function getAdminNavGroups(): NavGroup[] {
  return [
    {
      label: 'Principal',
      items: [
        { label: 'Dashboard',    href: '/admin/dashboard',  Icon: Icons.dashboard   },
        { label: 'Propiedades',  href: '/admin/properties', Icon: Icons.propiedades },
      ],
    },
    {
      label: 'Personas',
      items: [
        { label: 'Residentes',  href: '/admin/residents', Icon: Icons.residentes },
        { label: 'Prospectos',   href: '/admin/prospects',    Icon: Icons.prospectos  },
        { label: 'Entrevistas',   href: '/admin/entrevistas',  Icon: Icons.entrevistas },
      ],
    },
    {
      label: 'Operaciones',
      items: [
        { label: 'Tickets',       href: '/admin/operations/tickets',            Icon: Icons.tickets       },
        { label: 'Visitas',       href: '/admin/operations/visits',             Icon: Icons.visitas       },
        { label: 'Mantenimiento', href: '/admin/operations/maintenance-orders', Icon: Icons.mantenimiento },
        { label: 'Áreas comunes', href: '/admin/operations/resources',          Icon: Icons.areas         },
        { label: 'Notif. turnos', href: '/admin/operations/resource-notifications', Icon: Icons.areas       },
      ],
    },
    {
      label: 'Finanzas',
      items: [
        { label: 'Resumen',   href: '/admin/finance/resumen',    Icon: Icons.resumen   },
        { label: 'Contratos', href: '/admin/contracts',          Icon: Icons.contratos },
        { label: 'Pagos',     href: '/admin/finance/payments',   Icon: Icons.pagos     },
        { label: 'Gastos',    href: '/admin/finance/expenses',   Icon: Icons.gastos    },
        { label: 'Depósitos', href: '/admin/finance/deposits',   Icon: Icons.deposito  },
      ],
    },
    {
      label: 'Sistema',
      items: [
        { label: 'Configuración', href: '/admin/settings', Icon: Icons.config },
      ],
    },
  ];
}

// Portal residente
export function getResidentNavItems(): NavItem[] {
  return [
    { label: 'Inicio',    href: '/portal/dashboard', Icon: Icons.dashboard  },
    { label: 'Pagos',     href: '/portal/payments',  Icon: Icons.pagos      },
    { label: 'Contrato',  href: '/portal/contrato',  Icon: Icons.contratos  },
    { label: 'Tickets',   href: '/portal/tickets',   Icon: Icons.tickets    },
    { label: 'Áreas',     href: '/portal/resources', Icon: Icons.areas      },
    { label: 'Perfil',    href: '/portal/profile',   Icon: Icons.config     },
  ];
}

// LucideIcon alias para backward compat
export type LucideIcon = FC<{ style?: React.CSSProperties }>;
