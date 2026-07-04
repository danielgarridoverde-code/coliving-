'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { LoloLogo } from '@/components/brand/lolo-logo';
import { apiClient } from '@/lib/api-client';
import { useAuthStore, homeRouteForRole } from '@/lib/auth-store';

const NAVY  = '#1F3A5F';
const TEAL  = '#5BAA9D';
const TERRA = '#E07A5F';
const BEIGE = '#F7F3EF';
const GRAY  = '#8FA0B0';
const RED   = '#D94F3D';

// ── PIN dot display ───────────────────────────────────────────────────────────
function PinDots({ value, max }: { value: string; max: number }) {
  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', margin: '20px 0 8px' }}>
      {Array.from({ length: max }).map((_, i) => (
        <div key={i} style={{
          width: 14, height: 14, borderRadius: '50%',
          background: i < value.length ? TEAL : 'rgba(91,170,157,.2)',
          transition: 'background .15s',
        }} />
      ))}
    </div>
  );
}

// ── Numeric keypad ────────────────────────────────────────────────────────────
function Keypad({ onKey, onDelete }: { onKey: (k: string) => void; onDelete: () => void }) {
  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 16 }}>
      {keys.map((k, i) => (
        k === '' ? <div key={i} /> :
        k === '⌫' ? (
          <button key={i} type="button" onClick={onDelete}
            style={{ height: 52, borderRadius: 14, border: '1.5px solid rgba(31,58,95,.12)', background: '#fff', fontSize: 20, color: NAVY, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', transition: 'background .1s' }}
            onMouseDown={e => (e.currentTarget.style.background = BEIGE)}
            onMouseUp={e => (e.currentTarget.style.background = '#fff')}>
            ⌫
          </button>
        ) : (
          <button key={i} type="button" onClick={() => onKey(k)}
            style={{ height: 52, borderRadius: 14, border: '1.5px solid rgba(31,58,95,.12)', background: '#fff', fontSize: 20, fontWeight: 600, color: NAVY, cursor: 'pointer', fontFamily: 'Poppins, sans-serif', transition: 'background .1s' }}
            onMouseDown={e => (e.currentTarget.style.background = BEIGE)}
            onMouseUp={e => (e.currentTarget.style.background = '#fff')}>
            {k}
          </button>
        )
      ))}
    </div>
  );
}

// ── Inner page (needs useSearchParams) ───────────────────────────────────────
function ClaimInner() {
  const params = useSearchParams();
  const token  = params.get('token') ?? '';
  const setToken = useAuthStore(s => s.setToken);

  const [info, setInfo]       = useState<{ first_name: string; last_name: string; room_name: string } | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [email, setEmail]     = useState('');
  const [pin, setPin]         = useState('');
  const [confirm, setConfirm] = useState('');
  const [phase, setPhase]     = useState<'pin' | 'confirm'>('pin');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]     = useState('');
  const [done, setDone]       = useState(false);

  const PIN_LEN = 6;

  useEffect(() => {
    if (!token) { setLoadErr('El enlace no tiene un token válido.'); return; }
    apiClient.get<{ first_name: string; last_name: string; room_name: string }>(
      `/auth/claim-info/${token}`
    ).then(setInfo).catch(() => setLoadErr('Este enlace ya fue usado o expiró.'));
  }, [token]);

  function handleKey(k: string) {
    if (phase === 'pin') {
      if (pin.length < PIN_LEN) setPin(p => p + k);
    } else {
      if (confirm.length < PIN_LEN) setConfirm(p => p + k);
    }
  }

  function handleDelete() {
    if (phase === 'pin') setPin(p => p.slice(0, -1));
    else setConfirm(p => p.slice(0, -1));
  }

  useEffect(() => {
    if (phase === 'pin' && pin.length === PIN_LEN) {
      setTimeout(() => setPhase('confirm'), 200);
    }
  }, [pin, phase]);

  useEffect(() => {
    if (phase === 'confirm' && confirm.length === PIN_LEN) {
      if (confirm !== pin) {
        setError('Los PINs no coinciden. Intenta de nuevo.');
        setTimeout(() => { setPin(''); setConfirm(''); setPhase('pin'); setError(''); }, 1400);
      }
    }
  }, [confirm, pin, phase]);

  async function handleSubmit() {
    if (!email.trim()) { setError('Ingresa tu correo electrónico.'); return; }
    if (pin !== confirm) { setError('Los PINs no coinciden.'); return; }
    if (pin.length < PIN_LEN) { setError('El PIN debe tener 6 dígitos.'); return; }
    setError(''); setSubmitting(true);
    try {
      await apiClient.post('/auth/claim-account', { token, email: email.trim(), pin });
      const loginRes = await apiClient.post<{ access_token: string }>('/auth/login', {
        username: email.trim(), pin,
      });
      setToken(loginRes.access_token);
      setDone(true);
      setTimeout(() => {
        const user = useAuthStore.getState().user;
        window.location.href = homeRouteForRole(user?.role);
      }, 1800);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'No se pudo activar la cuenta.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (!info && !loadErr) {
    return (
      <div style={{ textAlign: 'center', color: GRAY, paddingTop: 60 }}>
        <div style={{ width: 36, height: 36, border: `3px solid ${TEAL}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 14px' }} />
        Verificando tu enlace…
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // ── Error de token ────────────────────────────────────────────────────────
  if (loadErr) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <div style={{ fontSize: 36, marginBottom: 12 }}>🔗</div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, marginBottom: 8 }}>Enlace inválido</h2>
        <p style={{ fontSize: 13, color: GRAY, lineHeight: 1.6 }}>{loadErr}</p>
        <a href="/login" style={{ display: 'inline-block', marginTop: 20, fontSize: 13, color: TEAL, fontWeight: 600 }}>Ir al login</a>
      </div>
    );
  }

  // ── Éxito ─────────────────────────────────────────────────────────────────
  if (done) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>🎉</div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: NAVY, marginBottom: 8 }}>¡Cuenta activada!</h2>
        <p style={{ fontSize: 13, color: GRAY }}>Redirigiendo a tu portal…</p>
      </div>
    );
  }

  const allDone = pin.length === PIN_LEN && confirm.length === PIN_LEN && pin === confirm;

  return (
    <>
      {/* Greeting */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <p style={{ fontSize: 13, color: TEAL, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase', marginBottom: 6 }}>
          Bienvenido a LoLô
        </p>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: NAVY, marginBottom: 4 }}>
          Hola, {info!.first_name} 👋
        </h1>
        {info!.room_name && (
          <p style={{ fontSize: 13, color: GRAY }}>{info!.room_name}</p>
        )}
      </div>

      {/* Email */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: GRAY, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
          Tu correo electrónico
        </label>
        <input
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="juan@gmail.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={{ width: '100%', height: 44, border: '1.5px solid rgba(31,58,95,.15)', borderRadius: 11, padding: '0 14px', fontSize: 14, color: NAVY, fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box', background: '#fff' }}
          onFocus={e => e.target.style.borderColor = TEAL}
          onBlur={e => e.target.style.borderColor = 'rgba(31,58,95,.15)'}
        />
      </div>

      {/* PIN phase label */}
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: 13, color: GRAY, marginBottom: 0 }}>
          {phase === 'pin' ? 'Elige tu PIN de 6 dígitos' : 'Confirma tu PIN'}
        </p>
        <PinDots value={phase === 'pin' ? pin : confirm} max={PIN_LEN} />
        {error && <p style={{ fontSize: 12, color: RED, marginTop: 4 }}>{error}</p>}
      </div>

      <Keypad onKey={handleKey} onDelete={handleDelete} />

      {/* Submit */}
      <button
        type="button"
        disabled={!allDone || !email.trim() || submitting}
        onClick={handleSubmit}
        style={{
          width: '100%', height: 48, marginTop: 20, borderRadius: 13,
          background: allDone && email.trim() ? TEAL : 'rgba(91,170,157,.35)',
          color: '#fff', fontSize: 15, fontWeight: 600, border: 'none',
          cursor: allDone && email.trim() ? 'pointer' : 'not-allowed',
          fontFamily: 'Poppins, sans-serif', transition: 'background .15s',
        }}
      >
        {submitting ? 'Activando…' : 'Activar mi cuenta'}
      </button>
    </>
  );
}

// ── Page wrapper ──────────────────────────────────────────────────────────────
export default function ClaimPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: BEIGE, fontFamily: 'Poppins, sans-serif', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <LoloLogo width={100} />
        </div>
        <div style={{ background: '#fff', borderRadius: 20, padding: '32px 28px', boxShadow: '0 4px 24px rgba(31,58,95,.09)', border: '1px solid rgba(31,58,95,.07)' }}>
          <Suspense fallback={<div style={{ textAlign: 'center', color: GRAY }}>Cargando…</div>}>
            <ClaimInner />
          </Suspense>
        </div>
        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 11, color: 'rgba(143,160,176,.6)' }}>
          Tu lugar. Tu gente. Tu hogar.
        </p>
      </div>
    </div>
  );
}
