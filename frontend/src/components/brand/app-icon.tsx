/**
 * AppIcon — sistema de iconografía LoLô
 *
 * Equivalente web a SF Symbols para el stack Next.js/React.
 * Fuente: lucide-react (outline, rounded, monocromático).
 *
 * Reglas del sistema:
 *   - strokeWidth 1.75 siempre (SF Regular equivalent)
 *   - Tamaños: sm=20  md=24  lg=28
 *   - fill="none" en estado normal / fill=color en estado activo (filled)
 *   - Nunca mezclar strokeWidth en una misma pantalla
 *   - Área táctil mínima 44×44 px aunque el icono mida 24 px
 */

import type { LucideIcon } from 'lucide-react';

export type IconSize  = 'sm' | 'md' | 'lg';   // 20 | 24 | 28
export type IconColor = 'primary' | 'secondary' | 'active' | 'warning' | 'success' | 'muted';

const SIZE_PX: Record<IconSize, number> = {
  sm: 20,
  md: 24,
  lg: 28,
};

export const ICON_COLORS: Record<IconColor, string> = {
  primary:   '#1F3A5F',   // texto / acciones normales
  secondary: '#8FA0B0',   // iconos inactivos, secundarios
  active:    '#5BAA9D',   // tab activo, acción principal
  warning:   '#E07A5F',   // alertas, terracota
  success:   '#3DAA6E',   // éxito, confirmado
  muted:     '#B8C5D0',   // deshabilitado, placeholder
};

const STROKE_WIDTH = 1.75; // SF Symbols "Regular" — nunca cambiar por pantalla

interface AppIconProps {
  icon: LucideIcon;
  size?: IconSize;
  color?: IconColor;
  /** true en estado activo/seleccionado → icono filled */
  filled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function AppIcon({
  icon: Icon,
  size = 'md',
  color = 'primary',
  filled = false,
  className,
  style,
}: AppIconProps) {
  const px     = SIZE_PX[size];
  const stroke = ICON_COLORS[color];

  return (
    <Icon
      size={px}
      stroke={stroke}
      strokeWidth={STROKE_WIDTH}
      fill={filled ? stroke : 'none'}
      className={className}
      style={style}
    />
  );
}

/**
 * Mapping SF Symbol names → lucide-react exports
 * Importar el ícono correspondiente de 'lucide-react' donde se use.
 *
 * house               → Home
 * magnifyingglass     → Search
 * heart               → Heart
 * message             → MessageCircle
 * bell                → Bell
 * person.circle       → UserCircle
 * gearshape           → Settings
 * creditcard          → CreditCard
 * calendar            → Calendar
 * calendar.badge.plus → CalendarPlus
 * building.2          → Building2
 * bed.double          → BedDouble
 * person.2            → Users
 * doc.text            → FileText
 * doc                 → File
 * exclamationmark.bubble → MessageSquareWarning (AlertCircle como fallback)
 * wrench.and.screwdriver → Wrench
 * fork.knife          → Utensils
 * camera              → Camera
 * photo               → Image
 * mappin.and.ellipse  → MapPin
 * map                 → Map
 * line.3.horizontal.decrease.circle → Filter
 * arrow.up.arrow.down → ArrowUpDown
 * pencil              → Pencil
 * trash               → Trash2
 * plus.circle         → PlusCircle
 * xmark               → X
 * checkmark.circle    → CheckCircle
 * xmark.circle        → XCircle
 * arrow.down.circle   → ArrowDownCircle
 * arrow.up.circle     → ArrowUpCircle
 * square.and.arrow.up → Share2
 * dollarsign.circle   → CircleDollarSign
 * chart.line.uptrend  → TrendingUp
 * chart.line.downtrend→ TrendingDown
 * square.grid.2x2     → LayoutGrid
 * chart.bar           → BarChart2
 * exclamationmark.triangle → AlertTriangle
 * lock.shield         → ShieldCheck
 * key                 → Key
 * door.left.hand.open → DoorOpen
 * person.3            → Users2
 * building            → Building
 * clock.arrow.circlepath → History
 */
