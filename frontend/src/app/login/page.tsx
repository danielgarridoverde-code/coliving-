'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useLogin } from '@/features/auth/use-auth';
import { ApiError } from '@/lib/api-client';
import { LoloLogoWink } from '@/components/brand/lolo-logo';
import { ChevronLeft } from 'lucide-react';

const schema = z.object({
  username: z.string().min(1, 'Ingresa tu correo'),
  pin:      z.string().min(1, 'Ingresa tu contraseña'),
});
type Form = z.infer<typeof schema>;

const BG   = '#F8F7F5';
const NAVY = '#0071E3'  // trust blue CTA;
const GRAY = '#5F7488';
const RED   = '#D94F3D';

export default function LoginPage() {
  const login  = useLogin();
  const router = useRouter();
  const [view, setView]       = useState<'splash' | 'login'>('splash');
  const [showPass, setShowPass] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (v: Form) => login.mutate(v);

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', minHeight: '100vh',
      background: BG,
      alignItems: 'center', justifyContent: 'center',
      padding: '0 28px',
    }}>

      {view === 'splash' ? (

        /* ═══════════════ SPLASH ═══════════════ */
        <div style={{ width: '100%', maxWidth: 340, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>

          {/* Logo PNG oficial con guiño */}
          <div style={{ marginBottom: 18 }}>
            <LoloLogoWink width={210} bg={BG} />
          </div>

          {/* Tagline */}
          <p style={{
            fontSize: 15, fontWeight: 300, color: GRAY,
            letterSpacing: '0.01em', marginBottom: 72,
            textAlign: 'center', lineHeight: 1.5,
          }}>
            Tu lugar. Tu gente. Tu hogar.
          </p>

          {/* Botones */}
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              onClick={() => setView('login')}
              style={{
                width: '100%', height: 52, borderRadius: 999,
                background: NAVY, color: '#fff',
                fontSize: 15, fontWeight: 500, border: 'none', cursor: 'pointer',
                letterSpacing: '0.01em', transition: 'opacity .15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = '0.82')}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
              onMouseDown={e => (e.currentTarget.style.transform = 'scale(.98)')}
              onMouseUp={e => (e.currentTarget.style.transform = 'scale(1)')}
            >
              Iniciar sesión
            </button>

            <button
              onClick={() => router.push('/apply')}
              style={{
                width: '100%', height: 52, borderRadius: 999,
                background: 'transparent', color: NAVY,
                fontSize: 15, fontWeight: 500,
                border: '1.5px solid rgba(0,0,0,.22)', cursor: 'pointer',
                letterSpacing: '0.01em', transition: 'border-color .15s',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(0,0,0,.55)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(0,0,0,.22)')}
              onMouseDown={e => (e.currentTarget.style.transform = 'scale(.98)')}
              onMouseUp={e => (e.currentTarget.style.transform = 'scale(1)')}
            >
              Aplicar
            </button>
          </div>

          {/* Micro footer */}
          <p style={{ marginTop: 48, fontSize: 11, color: 'rgba(110,110,115,.45)', letterSpacing: '.04em' }}>
            © {new Date().getFullYear()} LoLô Co-Living
          </p>
        </div>

      ) : (

        /* ═══════════════ LOGIN FORM ═══════════════ */
        <div style={{ width: '100%', maxWidth: 340 }}>

          {/* Back */}
          <button
            onClick={() => setView('splash')}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              background: 'none', border: 'none', cursor: 'pointer',
              color: GRAY, fontSize: 15, fontWeight: 500,
              marginBottom: 44, padding: 0,
            }}
          >
            <ChevronLeft size={18} strokeWidth={1.75} />
            Volver
          </button>

          {/* Logo */}
          <div style={{ marginBottom: 28, textAlign: 'center' }}>
            <LoloLogoWink width={160} bg={BG} />
          </div>

          <h1 style={{ fontSize: 22, fontWeight: 600, color: NAVY, marginBottom: 6, letterSpacing: '-0.3px' }}>
            Bienvenido
          </h1>
          <p style={{ fontSize: 14, color: GRAY, marginBottom: 32, lineHeight: 1.5 }}>
            Ingresa tus credenciales para continuar
          </p>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Correo */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: GRAY, marginBottom: 7 }}>
                Correo electrónico
              </label>
              <input
                {...register('username')}
                type="email" inputMode="email" autoComplete="email"
                placeholder="tu@correo.com"
                style={{
                  width: '100%', height: 52, boxSizing: 'border-box',
                  border: `1.5px solid ${errors.username ? RED : 'rgba(0,0,0,.12)'}`,
                  borderRadius: 14, padding: '0 16px',
                  fontSize: 15, color: NAVY, background: '#fff',
                  outline: 'none',
                  transition: 'border-color .15s',
                }}
                onFocus={e => (e.target.style.borderColor = NAVY)}
                onBlur={e => (e.target.style.borderColor = errors.username ? RED : 'rgba(0,0,0,.12)')}
              />
              {errors.username && <p style={{ fontSize: 11, color: RED, marginTop: 4 }}>{errors.username.message}</p>}
            </div>

            {/* Contraseña */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 500, color: GRAY, marginBottom: 7 }}>
                Contraseña
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  {...register('pin')}
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••"
                  style={{
                    width: '100%', height: 52, boxSizing: 'border-box',
                    border: `1.5px solid ${errors.pin ? RED : 'rgba(0,0,0,.12)'}`,
                    borderRadius: 14, padding: '0 48px 0 16px',
                    fontSize: 15, color: NAVY, background: '#fff',
                    outline: 'none',
                    transition: 'border-color .15s',
                  }}
                  onFocus={e => (e.target.style.borderColor = NAVY)}
                  onBlur={e => (e.target.style.borderColor = errors.pin ? RED : 'rgba(0,0,0,.12)')}
                />
                <button type="button" onClick={() => setShowPass(p => !p)}
                  style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: GRAY, padding: 4, display: 'flex', alignItems: 'center' }}>
                  {showPass
                    ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
              {errors.pin && <p style={{ fontSize: 11, color: RED, marginTop: 4 }}>{errors.pin.message}</p>}
            </div>

            {/* Error API */}
            {login.isError && (
              <p style={{ fontSize: 13, color: RED, textAlign: 'center', marginTop: -4 }}>
                {login.error instanceof ApiError ? login.error.message : 'Usuario o contraseña incorrectos'}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit" disabled={login.isPending}
              style={{
                width: '100%', height: 52, borderRadius: 999,
                background: login.isPending ? 'rgba(0,0,0,.45)' : NAVY,
                color: '#fff', fontSize: 15, fontWeight: 500, border: 'none',
                cursor: login.isPending ? 'not-allowed' : 'pointer',
                marginTop: 8, transition: 'opacity .15s',
              }}
              onMouseEnter={e => { if (!login.isPending) e.currentTarget.style.opacity = '0.82'; }}
              onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
            >
              {login.isPending ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>

          <p style={{ marginTop: 24, textAlign: 'center', fontSize: 13, color: GRAY }}>
            <a href="/reset-pin" style={{ color: GRAY, textDecoration: 'none' }}>
              ¿Olvidaste tu PIN?
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
