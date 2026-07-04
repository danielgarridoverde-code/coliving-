'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { LoloLogo } from '@/components/brand/lolo-logo';
import { apiClient } from '@/lib/api-client';

const NAVY  = '#1F3A5F';
const TEAL  = '#5BAA9D';
const BEIGE = '#F7F3EF';
const GRAY  = '#8FA0B0';
const RED   = '#D94F3D';
const GREEN = '#3DAA6E';

// ── PIN dot display ───────────────────────────────────────────────────────────
function PinDots({ value, max }: { value: string; max: number }) {
  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'center', margin: '16px 0 8px' }}>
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

function Keypad({ onKey, onDelete }: { onKey: (k: string) => void; onDelete: () => void }) {
  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 12 }}>
      {keys.map((k, i) => (
        k === '' ? <div key={i} /> :
        k === '⌫' ? (
          <button key={i} type="button" onClick={onDelete}
            style={{ height: 52, borderRadius: 14, border: '1.5px solid rgba(31,58,95,.12)', background: '#fff', fontSize: 20, color: NAVY, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}
            onMouseDown={e => (e.currentTarget.style.background = BEIGE)}
            onMouseUp={e => (e.currentTarget.style.background = '#fff')}>⌫</button>
        ) : (
          <button key={i} type="button" onClick={() => onKey(k)}
            style={{ height: 52, borderRadius: 14, border: '1.5px solid rgba(31,58,95,.12)', background: '#fff', fontSize: 20, fontWeight: 600, color: NAVY, cursor: 'pointer', fontFamily: 'Poppins, sans-serif' }}
            onMouseDown={e => (e.currentTarget.style.background = BEIGE)}
            onMouseUp={e => (e.currentTarget.style.background = '#fff')}>{k}</button>
        )
      ))}
    </div>
  );
}

// ── Request step (no token) ───────────────────────────────────────────────────
function RequestStep() {
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading]       = useState(false);
  const [sent, setSent]             = useState(false);
  const [error, setError]           = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim()) return;
    setError(''); setLoading(true);
    try {
      await apiClient.post('/auth/request-pin-reset', { identifier: identifier.trim() });
      setSent(true);
    } catch {
      setError('Ocurrió un error. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div style={{ textAlign: 'center', padding: '16px 0' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📬</div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, marginBottom: 8 }}>Revisa tu correo</h2>
        <p style={{ fontSize: 13, color: GRAY, lineHeight: 1.65 }}>
          Si encontramos tu cuenta, recibirás un enlace para cambiar tu PIN en los próximos minutos.
        </p>
        <a href="/login" style={{ display: 'inline-block', marginTop: 20, fontSize: 13, color: TEAL, fontWeight: 600 }}>
          Volver al login →
        </a>
      </div>
    );
  }

  return (
    <>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: NAVY, marginBottom: 6 }}>¿Olvidaste tu PIN?</h1>
        <p style={{ fontSize: 13, color: GRAY, lineHeight: 1.55 }}>
          Ingresa tu correo o teléfono y te enviaremos un enlace para crear uno nuevo.
        </p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: GRAY, textTransform: 'uppercase', letterSpacing: '.07em', marginBottom: 6 }}>
            Correo o teléfono
          </label>
          <input
            type="text"
            autoComplete="email"
            inputMode="email"
            placeholder="juan@gmail.com"
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            style={{ width: '100%', height: 44, border: '1.5px solid rgba(31,58,95,.15)', borderRadius: 11, padding: '0 14px', fontSize: 14, color: NAVY, fontFamily: 'Poppins, sans-serif', outline: 'none', boxSizing: 'border-box' }}
            onFocus={e => e.target.style.borderColor = TEAL}
            onBlur={e => e.target.style.borderColor = 'rgba(31,58,95,.15)'}
          />
        </div>

        {error && <p style={{ fontSize: 12, color: RED, textAlign: 'center' }}>{error}</p>}

        <button type="submit" disabled={!identifier.trim() || loading}
          style={{ width: '100%', height: 48, borderRadius: 13, background: identifier.trim() ? TEAL : 'rgba(91,170,157,.35)', color: '#fff', fontSize: 15, fontWeight: 600, border: 'none', cursor: identifier.trim() ? 'pointer' : 'not-allowed', fontFamily: 'Poppins, sans-serif' }}>
          {loading ? 'Enviando…' : 'Enviar enlace'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: GRAY }}>
        <a href="/login" style={{ color: TEAL, fontWeight: 600, textDecoration: 'none' }}>← Volver al login</a>
      </p>
    </>
  );
}

// ── Reset step (has token) ────────────────────────────────────────────────────
function ResetStep({ token }: { token: string }) {
  const [pin, setPin]         = useState('');
  const [confirm, setConfirm] = useState('');
  const [phase, setPhase]     = useState<'pin' | 'confirm'>('pin');
  const [error, setError]     = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone]       = useState(false);

  const PIN_LEN = 6;

  function handleKey(k: string) {
    if (phase === 'pin') { if (pin.length < PIN_LEN) setPin(p => p + k); }
    else { if (confirm.length < PIN_LEN) setConfirm(p => p + k); }
  }

  function handleDelete() {
    if (phase === 'pin') setPin(p => p.slice(0, -1));
    else setConfirm(p => p.slice(0, -1));
  }

  useEffect(() => {
    if (phase === 'pin' && pin.length === PIN_LEN) setTimeout(() => setPhase('confirm'), 200);
  }, [pin, phase]);

  useEffect(() => {
    if (phase === 'confirm' && confirm.length === PIN_LEN && confirm !== pin) {
      setError('Los PINs no coinciden. Intenta de nuevo.');
      setTimeout(() => { setPin(''); setConfirm(''); setPhase('pin'); setError(''); }, 1400);
    }
  }, [confirm, pin, phase]);

  async function submit() {
    if (pin !== confirm || pin.length < PIN_LEN) return;
    setSubmitting(true);
    try {
      await apiClient.post('/auth/reset-pin', { token, pin });
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el PIN.');
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (phase === 'confirm' && confirm.length === PIN_LEN && confirm === pin) submit();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirm, pin, phase]);

  if (done) {
    return (
      <div style={{ textAlign: 'center', padding: '24px 0' }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: NAVY, marginBottom: 8 }}>PIN actualizado</h2>
        <p style={{ fontSize: 13, color: GRAY, marginBottom: 20 }}>Ya puedes ingresar con tu nuevo PIN.</p>
        <a href="/login"
          style={{ display: 'inline-block', height: 44, lineHeight: '44px', padding: '0 28px', borderRadius: 13, background: TEAL, color: '#fff', fontSize: 14, fontWeight: 600, textDecoration: 'none', fontFamily: 'Poppins, sans-serif' }}>
          Ir al login
        </a>
      </div>
    );
  }

  return (
    <>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: NAVY, marginBottom: 4 }}>Nuevo PIN</h1>
        <p style={{ fontSize: 13, color: GRAY }}>
          {phase === 'pin' ? 'Elige tu nuevo PIN de 6 dígitos' : 'Confirma tu nuevo PIN'}
        </p>
        <PinDots value={phase === 'pin' ? pin : confirm} max={PIN_LEN} />
        {error && <p style={{ fontSize: 12, color: RED, marginTop: 2 }}>{error}</p>}
        {submitting && <p style={{ fontSize: 12, color: TEAL, marginTop: 2 }}>Guardando…</p>}
      </div>
      <Keypad onKey={handleKey} onDelete={handleDelete} />
    </>
  );
}

// ── Inner (needs useSearchParams) ─────────────────────────────────────────────
function Inner() {
  const params = useSearchParams();
  const token  = params.get('token');
  return token ? <ResetStep token={token} /> : <RequestStep />;
}

// ── Page wrapper ──────────────────────────────────────────────────────────────
export default function ResetPinPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: BEIGE, fontFamily: 'Poppins, sans-serif', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      <div style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <LoloLogo width={100} />
        </div>
        <div style={{ background: '#fff', borderRadius: 20, padding: '32px 28px', boxShadow: '0 4px 24px rgba(31,58,95,.09)', border: '1px solid rgba(31,58,95,.07)' }}>
          <Suspense fallback={<div style={{ textAlign: 'center', color: GRAY }}>Cargando…</div>}>
            <Inner />
          </Suspense>
        </div>
        <p style={{ textAlign: 'center', marginTop: 16, fontSize: 11, color: 'rgba(143,160,176,.6)' }}>
          Tu lugar. Tu gente. Tu hogar.
        </p>
      </div>
    </div>
  );
}
