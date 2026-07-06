'use client';

import Link from 'next/link';
import { ChevronLeft, UtensilsCrossed, WashingMachine, Users, Dog, Cigarette, Pill, DoorOpen, Star, CreditCard, RefreshCw, AlertTriangle, Home, Users2, ShieldAlert, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

// ── types ─────────────────────────────────────────────────────────────────────

interface Rule { icon: React.ReactNode; title: string; detail: string; }
interface RuleGroup { heading: string; groupIcon: React.ReactNode; rules: Rule[]; }

// ── data ──────────────────────────────────────────────────────────────────────

const RULE_GROUPS: RuleGroup[] = [
  {
    heading: 'Áreas comunes',
    groupIcon: <Home className="h-3.5 w-3.5" />,
    rules: [
      {
        icon: <UtensilsCrossed className="h-5 w-5" />,
        title: 'Cocina',
        detail: 'Debe quedar limpia y sin uso a partir de las 10:00 PM.',
      },
      {
        icon: <WashingMachine className="h-5 w-5" />,
        title: 'Lavandería',
        detail: 'Reserva tu turno desde el portal. Hay 2 turnos disponibles por día. El horario de uso termina a las 8:30 PM.',
      },
    ],
  },
  {
    heading: 'Visitas',
    groupIcon: <Users2 className="h-3.5 w-3.5" />,
    rules: [
      {
        icon: <Users className="h-5 w-5" />,
        title: 'Horario de visitas',
        detail: 'Visitas permitidas de 9:00 AM a 9:00 PM, máximo 5 horas continuas.',
      },
      {
        icon: <Star className="h-5 w-5" />,
        title: 'Visita nocturna',
        detail: 'Se permite 1 visita nocturna al mes, con aviso previo al administrador.',
      },
    ],
  },
  {
    heading: 'Prohibiciones',
    groupIcon: <ShieldAlert className="h-3.5 w-3.5" />,
    rules: [
      {
        icon: <Dog className="h-5 w-5" />,
        title: 'Mascotas',
        detail: 'No se permiten mascotas de ningún tipo.',
      },
      {
        icon: <Cigarette className="h-5 w-5" />,
        title: 'Fumar',
        detail: 'Está prohibido fumar dentro de las instalaciones.',
      },
      {
        icon: <Pill className="h-5 w-5" />,
        title: 'Sustancias ilícitas',
        detail: 'No se permiten drogas ni sustancias ilegales bajo ninguna circunstancia.',
      },
      {
        icon: <DoorOpen className="h-5 w-5" />,
        title: 'Subarrendamiento',
        detail: 'Está prohibido ceder o subarrendar el cuarto a terceros.',
      },
    ],
  },
  {
    heading: 'Pagos y contrato',
    groupIcon: <FileText className="h-3.5 w-3.5" />,
    rules: [
      {
        icon: <CreditCard className="h-5 w-5" />,
        title: 'Fecha de pago',
        detail: 'El pago mensual debe realizarse entre los días 28 y 30 de cada mes.',
      },
      {
        icon: <AlertTriangle className="h-5 w-5" />,
        title: 'Mora',
        detail: 'A partir del día 31 se genera una mora de $50 USD por cada día de retraso (Sección VI.B del contrato).',
      },
      {
        icon: <AlertTriangle className="h-5 w-5" />,
        title: 'Incumplimiento grave',
        detail: '5 días consecutivos de mora pueden resultar en terminación inmediata del contrato (Sección VII).',
      },
      {
        icon: <RefreshCw className="h-5 w-5" />,
        title: 'Renovación',
        detail: 'El contrato tiene vigencia de 3 meses. Si no deseas renovar, debes notificarlo por escrito con al menos 15 días de anticipación.',
      },
    ],
  },
];

// ── sub-components ─────────────────────────────────────────────────────────────

function RuleRow({ icon, title, detail, delay }: Rule & { delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30, delay }}
      className="ios-row-sep flex items-start gap-3 px-5 py-3.5"
    >
      <div
        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
        style={{ background: '#F2F2F7', color: '#5F7488' }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold" style={{ fontSize: '15px', color: '#1D1D1F' }}>{title}</p>
        <p className="mt-0.5 leading-snug" style={{ fontSize: '13px', color: '#5F7488' }}>{detail}</p>
      </div>
    </motion.div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────

export default function NormasPage() {
  let globalDelay = 0;

  return (
    <div className="ios-scroll pb-8">
      {/* ── Header ───────────────────────────────── */}
      <div
        className="sticky top-0 z-20 flex items-center gap-3 px-4 pt-safe"
        style={{
          background: 'rgba(242,242,247,0.94)',
          backdropFilter: 'blur(20px) saturate(180%)',
          WebkitBackdropFilter: 'blur(20px) saturate(180%)',
          borderBottom: '0.5px solid rgba(0,0,0,0.10)',
          minHeight: '52px',
        }}
      >
        <Link href="/portal/profile" aria-label="Volver">
          <ChevronLeft className="h-6 w-6" style={{ color: '#0071E3' }} />
        </Link>
        <h1 style={{ fontSize: '17px', fontWeight: 600, color: '#1D1D1F' }}>
          Normas y Convivencia
        </h1>
      </div>

      {/* ── Intro card ───────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30, delay: 0.05 }}
        className="mx-5 mt-6 rounded-[16px] border p-4"
        style={{ background: '#EBF3FF', borderColor: 'rgba(0,122,255,0.18)' }}
      >
        <p style={{ fontSize: '15px', fontWeight: 600, color: '#1D1D1F' }}>
          Bienvenido a la comunidad
        </p>
        <p className="mt-1 leading-snug" style={{ fontSize: '13px', color: '#5F7488' }}>
          Estas normas están diseñadas para garantizar un ambiente cómodo y respetuoso para todos los residentes. Su cumplimiento es parte de tu contrato de licencia de uso.
        </p>
      </motion.div>

      {/* ── Rule groups ──────────────────────────── */}
      <div className="mt-6 space-y-6">
        {RULE_GROUPS.map((group) => (
          <div key={group.heading}>
            <div className="mb-2 px-5 flex items-center gap-1.5">
              <span style={{ color: '#8FA0B0' }}>{group.groupIcon}</span>
              <p style={{ fontSize: '13px', fontWeight: 600, color: '#5F7488', textTransform: 'uppercase', letterSpacing: '0.4px', margin: 0 }}>
                {group.heading}
              </p>
            </div>
            <div
              className="mx-5 rounded-[16px] border bg-white overflow-hidden"
              style={{ borderColor: 'rgba(0,0,0,0.06)', boxShadow: '0px 1px 2px rgba(0,0,0,0.04), 0px 0px 1px rgba(0,0,0,0.06)' }}
            >
              {group.rules.map((rule) => {
                const d = globalDelay;
                globalDelay += 0.04;
                return <RuleRow key={rule.title} {...rule} delay={d} />;
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ── Footer note ──────────────────────────── */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mx-5 mt-6 text-center leading-snug"
        style={{ fontSize: '12px', color: '#8FA0B0' }}
      >
        El incumplimiento de estas normas puede resultar en advertencias formales o, en casos graves, en la terminación del contrato según lo estipulado en la Sección VII.
      </motion.p>
    </div>
  );
}
