import Link from 'next/link';

export const metadata = { title: 'Política de Privacidad — LoLô Co-Living' };

export default function PrivacyPolicyPage() {
  return (
    <main style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif', maxWidth: 720, margin: '0 auto', padding: '48px 24px 80px', color: '#1C1C1E' }}>
      <Link href="/" style={{ fontSize: 14, color: '#0071E3', textDecoration: 'none', display: 'inline-block', marginBottom: 32 }}>← Inicio</Link>

      <h1 style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.4, marginBottom: 8 }}>Política de Privacidad</h1>
      <p style={{ fontSize: 15, color: '#636366', marginBottom: 40 }}>Última actualización: 10 de julio de 2026</p>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>1. Quiénes somos</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          <strong>LoLô Co-Living</strong> (&ldquo;LoLô&rdquo;, &ldquo;nosotros&rdquo;, &ldquo;nuestro&rdquo;) opera la plataforma de gestión de coliving
          accesible en <strong>lolocoliving.com</strong>. Esta Política de Privacidad describe cómo recopilamos,
          usamos y protegemos tu información personal.
        </p>
        <p style={{ fontSize: 15, lineHeight: 1.6, color: '#636366', marginTop: 8 }}>
          Contacto: <a href="mailto:hola@lolocoliving.com" style={{ color: '#0071E3' }}>hola@lolocoliving.com</a>
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>2. Información que recopilamos</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>Podemos recopilar la siguiente información:</p>
        <ul style={{ fontSize: 17, lineHeight: 1.8, color: '#3A3A3C', paddingLeft: 24, marginTop: 12 }}>
          <li>Nombre completo, dirección de correo electrónico y número de teléfono</li>
          <li>Información de empleo e ingresos (para evaluación de solicitudes de arrendamiento)</li>
          <li>Fecha de nacimiento e identificación oficial (verificación de identidad)</li>
          <li>Preferencias de habitación y fecha de mudanza deseada</li>
          <li>Historial de pagos y transacciones dentro de la plataforma</li>
        </ul>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>3. Uso de la información</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>Usamos tu información para:</p>
        <ul style={{ fontSize: 17, lineHeight: 1.8, color: '#3A3A3C', paddingLeft: 24, marginTop: 12 }}>
          <li>Procesar y evaluar solicitudes de arrendamiento</li>
          <li>Gestionar tu residencia y pagos de renta</li>
          <li>Comunicarnos contigo sobre el estado de tu solicitud o contrato</li>
          <li>Enviarte notificaciones SMS relacionadas con tu solicitud o residencia (con tu consentimiento)</li>
          <li>Mejorar nuestros servicios y la experiencia en la plataforma</li>
          <li>Cumplir con obligaciones legales y contractuales</li>
        </ul>
      </section>

      <section style={{ marginBottom: 36, background: '#F2F2F7', borderRadius: 16, padding: '24px 28px' }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>4. Mensajes SMS y comunicaciones móviles</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Al proporcionar tu número de teléfono en el formulario de solicitud y marcar tu consentimiento,
          autorizas a <strong>LoLô Co-Living</strong> a enviarte mensajes SMS relacionados con:
        </p>
        <ul style={{ fontSize: 17, lineHeight: 1.8, color: '#3A3A3C', paddingLeft: 24, marginTop: 12 }}>
          <li>Actualizaciones sobre el estado de tu solicitud de arrendamiento</li>
          <li>Confirmaciones de citas de visita a las habitaciones</li>
          <li>Avisos importantes sobre tu contrato o residencia</li>
        </ul>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C', marginTop: 16 }}>
          La frecuencia máxima es de <strong>4 mensajes por mes</strong>. Pueden aplicar tarifas de mensajes y datos
          según tu plan celular. Puedes cancelar en cualquier momento respondiendo <strong>STOP</strong>.
          Para obtener ayuda, responde <strong>HELP</strong>.
        </p>
        <p style={{ fontSize: 15, fontWeight: 600, color: '#E07A5F', marginTop: 16, borderTop: '1px solid rgba(0,0,0,.08)', paddingTop: 16 }}>
          La información móvil (número de teléfono y datos de mensajería) NO será compartida con
          terceros para fines de marketing ni vendida a ninguna empresa externa.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>5. Compartir información con terceros</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          No vendemos ni alquilamos tu información personal a terceros. Podemos compartir información
          únicamente con proveedores de servicios que nos ayudan a operar la plataforma (por ejemplo,
          proveedores de envío de correos electrónicos o mensajes de texto), siempre bajo acuerdos de
          confidencialidad y solo para los fines establecidos en esta política.
        </p>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C', marginTop: 12 }}>
          Podemos divulgar información cuando lo requiera la ley o para proteger los derechos de LoLô
          Co-Living, nuestros empleados o residentes.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>6. Seguridad de los datos</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Implementamos medidas técnicas y organizativas razonables para proteger tu información contra
          acceso no autorizado, pérdida o divulgación. Sin embargo, ningún sistema de transmisión de
          datos por Internet es completamente seguro.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>7. Tus derechos</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>Tienes derecho a:</p>
        <ul style={{ fontSize: 17, lineHeight: 1.8, color: '#3A3A3C', paddingLeft: 24, marginTop: 12 }}>
          <li>Acceder a la información personal que tenemos sobre ti</li>
          <li>Solicitar la corrección de datos incorrectos</li>
          <li>Solicitar la eliminación de tu información (sujeto a obligaciones legales)</li>
          <li>Cancelar la recepción de mensajes SMS en cualquier momento respondiendo STOP</li>
        </ul>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C', marginTop: 12 }}>
          Para ejercer estos derechos, contáctanos en{' '}
          <a href="mailto:hola@lolocoliving.com" style={{ color: '#0071E3' }}>hola@lolocoliving.com</a>.
        </p>
      </section>

      <section style={{ marginBottom: 36 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 12 }}>8. Cambios a esta política</h2>
        <p style={{ fontSize: 17, lineHeight: 1.65, color: '#3A3A3C' }}>
          Podemos actualizar esta Política de Privacidad ocasionalmente. La fecha de &ldquo;Última actualización&rdquo;
          al inicio de esta página refleja la versión más reciente. Te notificaremos de cambios
          significativos por correo electrónico o mediante un aviso en nuestra plataforma.
        </p>
      </section>

      <div style={{ borderTop: '1px solid rgba(0,0,0,.08)', paddingTop: 32, display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        <Link href="/legal/terms" style={{ fontSize: 15, color: '#0071E3', textDecoration: 'none' }}>Términos y Condiciones</Link>
        <Link href="/apply" style={{ fontSize: 15, color: '#0071E3', textDecoration: 'none' }}>Formulario de Solicitud</Link>
        <a href="mailto:hola@lolocoliving.com" style={{ fontSize: 15, color: '#0071E3', textDecoration: 'none' }}>Contacto</a>
      </div>
    </main>
  );
}
