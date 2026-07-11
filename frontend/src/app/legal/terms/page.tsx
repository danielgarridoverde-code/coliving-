import Link from 'next/link';

export const metadata = { title: 'Términos y Condiciones — LoLô Co-Living' };

export default function TermsPage() {
  return (
    <main style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif', maxWidth: 720, margin: '0 auto', padding: '48px 24px 80px', color: '#1C1C1E' }}>
      <Link href="/" style={{ fontSize: 14, color: '#0071E3', textDecoration: 'none', display: 'inline-block', marginBottom: 32 }}>← Inicio</Link>

      <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.4, marginBottom: 8 }}>Términos y Condiciones</h1>
      <p style={{ fontSize: 15, color: '#636366', marginBottom: 40 }}>Última actualización: 10 de julio de 2026</p>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>1. Aceptación de los términos</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Al utilizar la plataforma <strong>LoLô Co-Living</strong> (&ldquo;lolocoliving.com&rdquo;), incluyendo el formulario de
          solicitud de arrendamiento, aceptas estos Términos y Condiciones en su totalidad. Si no estás de acuerdo,
          por favor no uses la plataforma.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>2. Descripción del servicio</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          LoLô Co-Living es una plataforma de gestión de espacios de vivienda compartida (coliving).
          Permite a solicitantes aplicar para arrendar habitaciones, agendar visitas y gestionar su residencia,
          y a los operadores administrar propiedades, contratos y pagos.
        </p>
      </section>

      <section style={{ marginBottom: 36, background: '#F2F2F7', borderRadius: 16, padding: '24px 28px' }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>3. Programa de mensajes SMS</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          <strong>Nombre del programa:</strong> LoLô Co-Living Notificaciones SMS
        </p>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C', marginTop: 12 }}>
          <strong>Descripción:</strong> Enviamos mensajes SMS transaccionales relacionados con solicitudes de arrendamiento
          (actualizaciones de estatus, confirmaciones de visitas) y avisos importantes para residentes activos
          (confirmaciones de contrato, recordatorios de pago). No enviamos mensajes promocionales o de marketing.
        </p>
        <ul style={{ fontSize: 17, lineHeight: 1.9, color: '#3A3A3C', paddingLeft: 24, marginTop: 16 }}>
          <li><strong>Frecuencia de mensajes:</strong> máximo 4 mensajes por mes</li>
          <li><strong>Tarifas:</strong> Pueden aplicar tarifas de mensajes y datos según tu operador celular</li>
          <li><strong>Para cancelar:</strong> Responde <strong>STOP</strong> en cualquier momento</li>
          <li><strong>Para obtener ayuda:</strong> Responde <strong>HELP</strong> o contáctanos en hola@lolocoliving.com</li>
          <li><strong>Soporte:</strong> <a href="mailto:hola@lolocoliving.com" style={{ color: '#0071E3' }}>hola@lolocoliving.com</a></li>
        </ul>
        <p style={{ fontSize: 15, color: '#636366', marginTop: 16, borderTop: '1px solid rgba(0,0,0,.08)', paddingTop: 16 }}>
          Los operadores de telefonía no son responsables por mensajes retrasados o no entregados.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>4. Consentimiento para comunicaciones</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Al proporcionar tu número de teléfono en el formulario de solicitud, otorgas tu consentimiento expreso
          para recibir mensajes SMS de <strong>LoLô Co-Living</strong> relacionados con tu solicitud o residencia.
          Este consentimiento es opcional y no afecta tu capacidad de aplicar para una habitación por otros medios.
        </p>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C', marginTop: 12 }}>
          El consentimiento puede ser revocado en cualquier momento respondiendo <strong>STOP</strong> a cualquier
          mensaje de texto que recibas de nuestra parte.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>5. Uso aceptable</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>Está prohibido:</p>
        <ul style={{ fontSize: 17, lineHeight: 1.8, color: '#3A3A3C', paddingLeft: 24, marginTop: 12 }}>
          <li>Proporcionar información falsa en el formulario de solicitud</li>
          <li>Usar la plataforma para actividades ilegales o fraudulentas</li>
          <li>Interferir con el funcionamiento de la plataforma o los servicios de otros usuarios</li>
          <li>Compartir credenciales de acceso con terceros no autorizados</li>
        </ul>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>6. Limitación de responsabilidad</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          LoLô Co-Living no garantiza la disponibilidad continua de la plataforma ni se responsabiliza por
          daños indirectos derivados del uso o la imposibilidad de uso de los servicios. La responsabilidad
          máxima de LoLô hacia cualquier usuario no excederá los montos efectivamente pagados por dicho usuario
          en los últimos 3 meses.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>7. Ley aplicable</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Estos términos se rigen por las leyes aplicables en el lugar donde opera la propiedad de LoLô
          Co-Living. Cualquier disputa será resuelta mediante arbitraje o en los tribunales competentes
          de la jurisdicción correspondiente.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>8. Modificaciones</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          LoLô Co-Living se reserva el derecho de modificar estos Términos en cualquier momento.
          Las modificaciones entran en vigor al publicarse en esta página. El uso continuado de la
          plataforma después de dichas modificaciones implica la aceptación de los nuevos términos.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>9. Contacto</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Para preguntas sobre estos términos o sobre el programa de mensajes SMS:
        </p>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C', marginTop: 8 }}>
          <strong>LoLô Co-Living</strong><br />
          Email: <a href="mailto:hola@lolocoliving.com" style={{ color: '#0071E3' }}>hola@lolocoliving.com</a><br />
          Web: <a href="https://lolocoliving.com/apply" style={{ color: '#0071E3' }}>lolocoliving.com/apply</a>
        </p>
      </section>

      <div style={{ borderTop: '1px solid rgba(0,0,0,.08)', paddingTop: 32, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <Link href="/legal/privacy" style={{ fontSize: 15, color: '#0071E3', textDecoration: 'none' }}>Política de Privacidad</Link>
        <Link href="/apply" style={{ fontSize: 15, color: '#0071E3', textDecoration: 'none' }}>Formulario de Solicitud</Link>
        <a href="mailto:hola@lolocoliving.com" style={{ fontSize: 15, color: '#0071E3', textDecoration: 'none' }}>Contacto</a>
      </div>
    </main>
  );
}
