'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLogin } from '@/features/auth/use-auth';
import { ApiError } from '@/lib/api-client';
import { LoloLogo } from '@/components/brand/lolo-logo';

const schema = z.object({
  username: z.string().min(1, 'Ingresa tu correo electrónico'),
  pin:      z.string().min(1, 'Ingresa tu contraseña'),
});
type Form = z.infer<typeof schema>;

const N  = '#1F3A5F';
const T  = '#5BAA9D';
const TE = '#E07A5F';
const B  = '#F7F3EF';
const G3 = '#8FA0B0';
const RD = '#D94F3D';

export default function LoginPage() {
  const login = useLogin();
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (v: Form) => login.mutate(v);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: B, fontFamily: "'Poppins', sans-serif" }}>

      {/* ── Panel izquierdo ── */}
      <div style={{ display: 'none', width: '52%', flexDirection: 'column', justifyContent: 'space-between', padding: 56, position: 'relative', overflow: 'hidden', background: B }}
        className="lg:flex">
        {/* Blobs decorativos */}
        <div style={{ position: 'absolute', width: 480, height: 480, borderRadius: '50%', background: 'radial-gradient(circle, rgba(91,170,157,0.13) 0%, transparent 70%)', top: -120, right: -100, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', width: 360, height: 360, borderRadius: '50%', background: 'radial-gradient(circle, rgba(224,122,95,0.11) 0%, transparent 70%)', bottom: 60, left: -80, pointerEvents: 'none' }} />

        {/* Logo */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <LoloLogo width={180} />
          <p style={{ fontSize: 15, color: T, marginTop: 10, fontWeight: 500 }}>Tu lugar. Tu gente. Tu hogar.</p>
        </div>

        {/* Copy */}
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h2 style={{ fontSize: 34, fontWeight: 700, color: N, lineHeight: '44px', letterSpacing: '-.5px', marginBottom: 28 }}>
            Gestiona tu<br />coliving desde<br />un solo lugar.
          </h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {['Ciclo de vida del residente','Contratos, pagos y depósitos','Mantenimiento y operaciones','Analytics de inversión'].map(t => (
              <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(91,170,157,.15)', border: '1px solid rgba(91,170,157,.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none"><path d="M1 4L3.5 6.5L9 1" stroke={T} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
                <span style={{ fontSize: 15, color: N, opacity: .75 }}>{t}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 32, height: 10, borderRadius: 999, background: N }} />
          <span style={{ width: 32, height: 10, borderRadius: 999, background: T }} />
          <span style={{ width: 32, height: 10, borderRadius: 999, background: TE }} />
          <span style={{ fontSize: 12, color: N, opacity: .3, marginLeft: 4 }}>© {new Date().getFullYear()} LoLô</span>
        </div>
      </div>

      {/* Divisor */}
      <div className="hidden lg:block" style={{ width: 1, background: 'rgba(31,58,95,.08)', margin: '48px 0' }} />

      {/* ── Panel derecho — formulario ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', background: B }}>

        {/* Logo mobile */}
        <div className="lg:hidden" style={{ marginBottom: 32 }}>
          <LoloLogo width={120} />
        </div>

        <div style={{ width: '100%', maxWidth: 380 }}>

          {/* Card formulario */}
          <div style={{ background: '#fff', borderRadius: 20, padding: 36, boxShadow: '0 4px 24px rgba(31,58,95,.09)', border: '1px solid rgba(31,58,95,.07)' }}>

            {/* Cabecera */}
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: N, marginBottom: 4 }}>Bienvenido de vuelta</h1>
              <p style={{ fontSize: 13, color: G3 }}>Ingresa tu usuario y contraseña para continuar</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* Correo */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
                  Correo electrónico
                </label>
                <input
                  {...register('username')}
                  autoComplete="email"
                  type="email"
                  inputMode="email"
                  placeholder="tu@correo.com"
                  style={{ width: '100%', height: 44, border: `1.5px solid ${errors.username ? RD : 'rgba(31,58,95,.15)'}`, borderRadius: 11, padding: '0 14px', fontSize: 14, color: N, fontFamily: "'Poppins', sans-serif", outline: 'none', boxSizing: 'border-box', background: '#fff', transition: 'border-color .15s' }}
                  onFocus={e => e.target.style.borderColor = T}
                  onBlur={e => e.target.style.borderColor = errors.username ? RD : 'rgba(31,58,95,.15)'}
                />
                {errors.username && <p style={{ fontSize: 11, color: RD, marginTop: 4 }}>{errors.username.message}</p>}
              </div>

              {/* Contraseña */}
              <div>
                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: G3, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
                  Contraseña
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    {...register('pin')}
                    type={showPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••"
                    style={{ width: '100%', height: 44, border: `1.5px solid ${errors.pin ? RD : 'rgba(31,58,95,.15)'}`, borderRadius: 11, padding: '0 44px 0 14px', fontSize: 14, color: N, fontFamily: "'Poppins', sans-serif", outline: 'none', boxSizing: 'border-box', background: '#fff', transition: 'border-color .15s' }}
                    onFocus={e => e.target.style.borderColor = T}
                    onBlur={e => e.target.style.borderColor = errors.pin ? RD : 'rgba(31,58,95,.15)'}
                  />
                  <button type="button" onClick={() => setShowPass(p => !p)}
                    style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: G3, padding: 4 }}>
                    {showPass
                      ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    }
                  </button>
                </div>
                {errors.pin && <p style={{ fontSize: 11, color: RD, marginTop: 4 }}>{errors.pin.message}</p>}
              </div>

              {/* Error de login */}
              {login.isError && (
                <div style={{ background: '#FDECEA', border: '1px solid rgba(217,79,61,.2)', borderRadius: 11, padding: '12px 14px', fontSize: 13, color: RD }}>
                  {login.error instanceof ApiError ? login.error.message : 'Usuario o contraseña incorrectos'}
                </div>
              )}

              {/* Botón */}
              <button type="submit" disabled={login.isPending}
                style={{ width: '100%', height: 48, borderRadius: 13, background: login.isPending ? 'rgba(91,170,157,.6)' : T, color: '#fff', fontSize: 15, fontWeight: 600, border: 'none', cursor: login.isPending ? 'not-allowed' : 'pointer', fontFamily: "'Poppins', sans-serif", transition: 'background .15s', marginTop: 4 }}
                onMouseEnter={e => { if (!login.isPending) (e.target as HTMLElement).style.background = '#3D8C81'; }}
                onMouseLeave={e => { if (!login.isPending) (e.target as HTMLElement).style.background = T; }}
              >
                {login.isPending ? 'Ingresando…' : 'Ingresar'}
              </button>
            </form>
          </div>

          <p style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: G3 }}>
            <a href="/reset-pin" style={{ color: G3, textDecoration: 'none' }}>
              ¿Olvidaste tu PIN?
            </a>
            {' · '}
            ¿Eres nuevo?{' '}
            <a href="/apply" style={{ color: TE, fontWeight: 600, textDecoration: 'none' }}>
              Postúlate aquí →
            </a>
          </p>
          <p style={{ marginTop: 8, textAlign: 'center', fontSize: 11, color: 'rgba(143,160,176,.6)' }}>
            Tu lugar. Tu gente. Tu hogar.
          </p>
        </div>
      </div>
    </div>
  );
}
