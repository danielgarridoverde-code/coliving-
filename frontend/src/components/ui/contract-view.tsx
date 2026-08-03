'use client';

/**
 * Renderer del contrato para el residente (y admin).
 * Entrada: texto del template con `<<<PAGE>>>` como salto de página,
 * `# Título`, `**negrita**` y líneas de checklist `☐/☑`.
 * Diseño: una hoja limpia y continua en la fuente de la app (coherente con
 * el resto), con separadores sutiles entre páginas. Legible en móvil, sin
 * cajas pesadas ni serif.
 */

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderLine(line: string, i: number): React.ReactNode {
  const t = line.trim();
  if (!t) return <div key={i} style={{ height: 10 }} />;
  if (t.startsWith('# ')) {
    return (
      <h3 key={i} style={{
        fontSize: 15, fontWeight: 700, color: '#1D1D1F',
        margin: '18px 0 8px', letterSpacing: '-.2px',
      }}>{t.slice(2)}</h3>
    );
  }
  // Línea de firma / campo en blanco (guiones bajos) → raya reglada limpia,
  // NO un run de guiones que se va horizontal e infinito en el móvil.
  if (/_{3,}/.test(t)) {
    const label = t.replace(/_{3,}/g, ' ').replace(/\s+/g, ' ').trim();
    return (
      <div key={i} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap', margin: '14px 0 6px' }}>
        {label && <span style={{ fontSize: 13.5, color: '#3A3A3C', flexShrink: 0 }}>{label}</span>}
        <span style={{ flex: '1 1 140px', minWidth: 120, borderBottom: '1px solid #C7C7CC', height: 18 }} />
      </div>
    );
  }
  const html = escapeHtml(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  const isCheck = t.startsWith('☐') || t.startsWith('☑');
  return (
    <p key={i} style={{
      fontSize: 13.5, lineHeight: 1.6, color: '#3A3A3C',
      margin: isCheck ? '3px 0' : '5px 0',
      overflowWrap: 'anywhere', wordBreak: 'break-word',
    }} dangerouslySetInnerHTML={{ __html: html }} />
  );
}

export function ContractView({ text }: { text: string }) {
  const pages = (text || '').split('<<<PAGE>>>').map(p => p.trim()).filter(Boolean);
  if (!pages.length) return null;

  return (
    <div style={{
      background: '#fff',
      border: '1px solid rgba(0,0,0,.07)',
      borderRadius: 16,
      boxShadow: '0 1px 3px rgba(0,0,0,.05)',
      overflow: 'hidden',
      fontFamily: 'var(--font-app)',
    }}>
      {pages.map((page, pi) => (
        <div key={pi} style={{
          padding: 'clamp(18px, 5vw, 28px)',
          borderTop: pi > 0 ? '1px solid rgba(0,0,0,.06)' : 'none',
        }}>
          {page.split('\n').map(renderLine)}
          <div style={{
            textAlign: 'right', fontSize: 11, color: '#AEAEB2',
            marginTop: 18, fontWeight: 500,
          }}>
            Página {pi + 1} de {pages.length}
          </div>
        </div>
      ))}
    </div>
  );
}
