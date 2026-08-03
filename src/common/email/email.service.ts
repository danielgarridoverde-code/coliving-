import { Injectable, Logger } from '@nestjs/common';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

// ── Shared email design system ────────────────────────────────────────────────
const FONT = `-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue',Arial,sans-serif`;

const LOGO_URL = 'https://lolocoliving.com/images/lolo_logo_transparente.png';

const LOGO_HEADER = `
<div style="background:#FFFFFF;padding:24px 32px 18px;border-bottom:1px solid rgba(0,0,0,0.07);">
  <table style="width:100%;border-collapse:collapse;">
    <tr>
      <td style="vertical-align:middle;">
        <img src="${LOGO_URL}" alt="LoLô" width="88" style="display:block;width:88px;height:auto;border:0;" />
        <p style="font-family:${FONT};font-size:11px;color:#6E6E73;margin:4px 0 0;letter-spacing:0.02em;">Co-Living · Smyrna, TN</p>
      </td>
      <td style="text-align:right;vertical-align:top;">
        <p style="font-family:${FONT};font-size:11px;color:#AEAEB2;margin:0;"><a href="https://lolocoliving.com" style="color:#AEAEB2;text-decoration:none;">lolocoliving.com</a></p>
      </td>
    </tr>
  </table>
</div>`;

const FOOTER_HTML = `
<div style="background:#F5F5F7;padding:20px 32px;text-align:center;border-top:1px solid rgba(0,0,0,0.07);">
  <p style="font-family:${FONT};font-size:12px;color:#AEAEB2;margin:0;line-height:1.6;">
    © 2026 LoLô Co-Living · 116 Raspberry Lane, Smyrna, TN 37167<br>
    <a href="mailto:info@lolocoliving.com" style="color:#0071E3;text-decoration:none;">info@lolocoliving.com</a>
  </p>
</div>`;

function wrap(content: string): string {
  return `<div style="font-family:${FONT};max-width:580px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid rgba(0,0,0,0.08);box-shadow:0 2px 16px rgba(0,0,0,0.06);">
  ${LOGO_HEADER}
  <div style="padding:28px 32px;">
    ${content}
  </div>
  ${FOOTER_HTML}
</div>`;
}

function row(label: string, value: string, highlight = false): string {
  return `<tr>
    <td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">${label}</td>
    <td style="padding:8px 0;font-size:14px;font-weight:${highlight ? '700' : '500'};color:${highlight ? '#1D1D1F' : '#1D1D1F'};text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${value}</td>
  </tr>`;
}

function card(content: string): string {
  return `<div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;margin-bottom:16px;">
    <table style="width:100%;border-collapse:collapse;">
      ${content}
    </table>
  </div>`;
}

function cta(href: string, label: string): string {
  return `<div style="text-align:center;margin:24px 0 8px;">
    <a href="${href}" style="display:inline-block;background:#0071E3;color:#fff;padding:14px 32px;border-radius:980px;font-size:15px;font-weight:600;text-decoration:none;letter-spacing:-0.01em;">${label}</a>
  </div>`;
}

function successBadge(text: string): string {
  return `<div style="background:#E8F8EC;border-radius:10px;padding:14px 20px;border:1.5px solid rgba(52,199,89,0.2);text-align:center;margin-top:16px;">
    <p style="font-family:${FONT};margin:0;font-size:14px;font-weight:600;color:#1A7A35;">✓ ${text}</p>
  </div>`;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly apiKey = process.env.RESEND_API_KEY;
  private readonly fromDefault = 'LoLô Co-Living <info@lolocoliving.com>';

  async send(payload: EmailPayload): Promise<void> {
    if (!this.apiKey) {
      this.logger.log(`[EMAIL → ${payload.to}] ${payload.subject} (no RESEND_API_KEY)`);
      return;
    }
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: payload.from ?? this.fromDefault,
          to: [payload.to],
          subject: payload.subject,
          html: payload.html,
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        this.logger.error(`Resend error ${res.status}: ${body}`);
      }
    } catch (err) {
      this.logger.error(`Email send failed: ${(err as Error).message}`);
    }
  }

  welcomeHtml(firstName: string, claimUrl: string): string {
    return wrap(`
      <h1 style="font-size:22px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">¡Bienvenido, ${firstName}!</h1>
      <p style="font-size:15px;color:#6E6E73;line-height:1.6;margin:0 0 24px;">Tu cuenta ha sido creada en LoLô Co-Living. Actívala ahora para acceder a tu portal y elegir tu PIN.</p>
      ${cta(claimUrl, 'Activar mi cuenta →')}
      <p style="font-size:13px;color:#AEAEB2;text-align:center;margin:12px 0 0;line-height:1.5;">Este enlace es válido por 30 días. Si no esperabas este correo, ignóralo.</p>
    `);
  }

  pinResetHtml(firstName: string, resetUrl: string): string {
    return wrap(`
      <h1 style="font-size:22px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Cambiar PIN</h1>
      <p style="font-size:15px;color:#6E6E73;line-height:1.6;margin:0 0 24px;">Hola ${firstName}, recibimos una solicitud para cambiar tu PIN de acceso.</p>
      ${cta(resetUrl, 'Cambiar mi PIN')}
      <p style="font-size:13px;color:#AEAEB2;text-align:center;margin:12px 0 0;line-height:1.5;">Este enlace es válido por 2 horas. Si no solicitaste este cambio, ignora este correo.</p>
    `);
  }

  paymentReportedHtml(opts: { firstName: string; lastName: string; room: string; amount: string; method: string; reference: string; adminUrl: string; paymentId: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">Nuevo reporte de pago</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;"><b style="color:#1D1D1F;">${opts.firstName} ${opts.lastName}</b> (${opts.room}) reportó un pago. Por favor confírmalo.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Residente</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#1D1D1F;text-align:right;">${opts.firstName} ${opts.lastName}</td></tr>
        ${row('Habitación', opts.room)}
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Monto</td><td style="padding:8px 0;font-size:18px;font-weight:800;color:#3DAA6E;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.amount}</td></tr>
        ${row('Método', opts.method)}
        ${opts.reference ? row('Referencia', opts.reference) : ''}
      `)}
      ${cta(opts.adminUrl, 'Confirmar pago →')}
    `);
  }

  receiptHtml(opts: { firstName: string; lastName: string; room: string; property: string; contractNumber: string; amount: string; method: string; paymentDate: string; confirmedAt: string; receiptNumber: string; period: string }): string {
    const LOGO_SVG = `<svg viewBox="0 0 900 300" width="110" height="37" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M120 60 V220 Q120 240 140 240 H210" stroke="#1D1D1F" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M310,95 C328,95 341,106 354,121 C366,136 370,145 370,160 L370,201 C370,225 352,240 329,240 L291,240 C268,240 250,225 250,201 L250,160 C250,145 254,136 266,121 C279,106 292,95 310,95 Z" stroke="#1D1D1F" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M430 60 V220 Q430 240 450 240 H520" stroke="#1D1D1F" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M620,95 C638,95 651,106 664,121 C676,136 680,145 680,160 L680,201 C680,225 662,240 639,240 L601,240 C578,240 560,225 560,201 L560,160 C560,145 564,136 576,121 C589,106 602,95 620,95 Z" stroke="#1D1D1F" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M585,68 L620,42 L655,68" stroke="#0071E3" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Recibo ${opts.receiptNumber}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif; background: #F5F5F7; color: #1D1D1F; -webkit-font-smoothing: antialiased; }
    .page { max-width: 620px; margin: 40px auto; background: #FFFFFF; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 32px rgba(0,0,0,0.10); }
    .header { background: #FFFFFF; padding: 32px 36px 24px; border-bottom: 1px solid rgba(0,0,0,0.08); display: flex; justify-content: space-between; align-items: flex-start; }
    .receipt-badge { background: #E8F8EC; border-radius: 8px; padding: 6px 12px; display: inline-flex; align-items: center; gap: 6px; margin-top: 12px; }
    .receipt-badge span { font-size: 13px; font-weight: 600; color: #1A7A35; }
    .receipt-number { text-align: right; }
    .receipt-number p { font-size: 11px; color: #AEAEB2; margin-bottom: 2px; letter-spacing: 0.05em; text-transform: uppercase; }
    .receipt-number strong { font-size: 16px; font-weight: 700; color: #1D1D1F; }
    .body { padding: 28px 36px 36px; }
    .section { background: #F5F5F7; border-radius: 14px; padding: 20px 22px; margin-bottom: 16px; }
    .section-label { font-size: 11px; font-weight: 700; color: #AEAEB2; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 14px; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-top: 1px solid rgba(0,0,0,0.06); }
    .row:first-of-type { border-top: none; }
    .row-label { font-size: 13px; color: #6E6E73; }
    .row-value { font-size: 14px; font-weight: 500; color: #1D1D1F; text-align: right; }
    .amount-row { margin-top: 16px; padding-top: 16px; border-top: 2px solid rgba(0,0,0,0.08); display: flex; justify-content: space-between; align-items: center; }
    .amount-label { font-size: 15px; font-weight: 600; color: #1D1D1F; }
    .amount-value { font-size: 32px; font-weight: 800; color: #1D1D1F; letter-spacing: -1px; }
    .confirmed-banner { background: #E8F8EC; border-radius: 12px; padding: 16px 20px; text-align: center; margin-top: 16px; }
    .confirmed-banner p { font-size: 14px; font-weight: 600; color: #1A7A35; margin: 0; }
    .confirmed-banner .sub { font-size: 12px; color: #3DAA6E; font-weight: 400; margin-top: 4px; }
    .footer { background: #F5F5F7; padding: 20px 36px; text-align: center; border-top: 1px solid rgba(0,0,0,0.06); }
    .footer p { font-size: 12px; color: #AEAEB2; line-height: 1.6; }
    .footer a { color: #0071E3; text-decoration: none; }
    @media print {
      body { background: white; }
      .page { box-shadow: none; border-radius: 0; margin: 0; max-width: 100%; }
      .print-hide { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="header">
      <div>
        ${LOGO_SVG}
        <div class="receipt-badge">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M10 3L5 8.5L2 5.5" stroke="#1A7A35" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Pago confirmado</span>
        </div>
      </div>
      <div class="receipt-number">
        <p>No. recibo</p>
        <strong>${opts.receiptNumber}</strong>
        <p style="margin-top:6px;">${opts.confirmedAt}</p>
      </div>
    </div>

    <div class="body">
      <div class="section">
        <p class="section-label">Residente</p>
        <div class="row"><span class="row-label">Nombre</span><span class="row-value" style="font-weight:700;">${opts.firstName} ${opts.lastName}</span></div>
        <div class="row"><span class="row-label">Propiedad</span><span class="row-value">${opts.property}</span></div>
        <div class="row"><span class="row-label">Habitación</span><span class="row-value">${opts.room}</span></div>
        <div class="row"><span class="row-label">Contrato</span><span class="row-value" style="font-size:12px;color:#6E6E73;">${opts.contractNumber}</span></div>
      </div>

      <div class="section">
        <p class="section-label">Concepto</p>
        <div class="row"><span class="row-label">Período</span><span class="row-value">${opts.period}</span></div>
        <div class="row"><span class="row-label">Fecha de pago</span><span class="row-value">${opts.paymentDate}</span></div>
        <div class="row"><span class="row-label">Método</span><span class="row-value">${opts.method}</span></div>
        <div class="amount-row">
          <span class="amount-label">Total pagado</span>
          <span class="amount-value" style="color:#3DAA6E;">${opts.amount}</span>
        </div>
      </div>

      <div class="confirmed-banner">
        <p>Recibo oficial emitido por LoLô Co-Living</p>
        <p class="sub">Guarda este documento como comprobante de pago.</p>
      </div>
    </div>

    <div class="footer">
      <p>LoLô Co-Living · 116 Raspberry Lane, Smyrna, TN 37167<br>
        <a href="mailto:info@lolocoliving.com">info@lolocoliving.com</a> · lolocoliving.com</p>
    </div>
  </div>

  <div class="print-hide" style="text-align:center;padding:20px;"><button onclick="window.print()" style="background:#0071E3;color:#fff;border:none;padding:12px 28px;border-radius:980px;font-size:15px;font-weight:600;cursor:pointer;font-family:-apple-system,sans-serif;">Descargar / Imprimir</button></div>
</body>
</html>`;
  }

  depositReceivedHtml(opts: {
    firstName: string; lastName: string; room: string; property: string; contractNumber: string;
    receiptNumber: string; date: string; amount: string;
  }): string {
    return wrap(`
      <h1 style="font-size:21px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">Recibimos tu depósito de garantía</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola <b style="color:#1D1D1F;">${opts.firstName}</b>, confirmamos la recepción de tu depósito de garantía. Este es tu comprobante oficial; guárdalo.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Residente</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;">${opts.firstName} ${opts.lastName}</td></tr>
        ${row('Propiedad', opts.property)}
        ${row('Habitación', opts.room || '—')}
        ${row('Contrato', `<span style="font-size:12px;color:#6E6E73;">${opts.contractNumber}</span>`)}
        ${row('No. recibo', `<span style="font-size:12px;color:#6E6E73;">${opts.receiptNumber}</span>`)}
        ${row('Fecha de recepción', opts.date)}
      `)}
      <div style="background:#EBF3FF;border-radius:12px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
        <span style="font-size:15px;font-weight:600;color:#1D1D1F;">Depósito recibido</span>
        <span style="font-size:26px;font-weight:800;color:#0071E3;letter-spacing:-0.5px;">${opts.amount}</span>
      </div>
      <div style="background:#F5F5F7;border-radius:10px;padding:14px 18px;margin-top:16px;">
        <p style="font-size:13px;color:#6E6E73;margin:0;line-height:1.55;">Tu depósito queda en custodia como garantía durante tu estancia. Al finalizar tu contrato se te devuelve, descontando únicamente reparaciones o pendientes debidamente documentados. Recibirás un recibo de devolución con el detalle.</p>
      </div>
      ${successBadge('Depósito en custodia — LoLô Co-Living')}
    `);
  }

  depositRefundHtml(opts: {
    firstName: string; lastName: string; room: string; property: string; contractNumber: string;
    receiptNumber: string; date: string;
    depositTotal: string; deductions: { description: string; amount: string }[]; deductionTotal: string;
    returnedAmount: string; mode: 'FULL' | 'PARTIAL' | 'RETAIN';
  }): string {
    const dedRows = opts.deductions.length
      ? opts.deductions.map(d =>
          `<tr><td style="padding:7px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">${d.description}</td><td style="padding:7px 0;font-size:14px;font-weight:600;color:#C4271E;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">− ${d.amount}</td></tr>`,
        ).join('')
      : `<tr><td style="padding:7px 0;font-size:13px;color:#AEAEB2;" colspan="2">Sin retenciones — devolución completa.</td></tr>`;

    const headline = opts.mode === 'RETAIN'
      ? 'Resolución de tu depósito de garantía'
      : 'Devolución de tu depósito de garantía';
    const intro = opts.mode === 'RETAIN'
      ? `Hola <b style="color:#1D1D1F;">${opts.firstName}</b>, te compartimos la resolución de tu depósito de garantía. En este caso el depósito fue retenido en su totalidad según el detalle siguiente.`
      : `Hola <b style="color:#1D1D1F;">${opts.firstName}</b>, te compartimos el recibo de la devolución de tu depósito de garantía con el detalle de lo retenido y lo devuelto.`;

    const returnedColor = Number(opts.returnedAmount.replace(/[^0-9.-]/g, '')) > 0 ? '#1A7A35' : '#6E6E73';

    return wrap(`
      <h1 style="font-size:21px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">${headline}</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">${intro}</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Residente</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;">${opts.firstName} ${opts.lastName}</td></tr>
        ${row('Propiedad', opts.property)}
        ${row('Habitación', opts.room || '—')}
        ${row('Contrato', `<span style="font-size:12px;color:#6E6E73;">${opts.contractNumber}</span>`)}
        ${row('No. recibo', `<span style="font-size:12px;color:#6E6E73;">${opts.receiptNumber}</span>`)}
        ${row('Fecha', opts.date)}
      `)}
      ${card(`
        <tr><td style="padding:8px 0;font-size:11px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.07em;" colspan="2">Detalle</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Depósito original</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.depositTotal}</td></tr>
        ${dedRows}
        ${row('Total retenido', `<span style="color:#C4271E;font-weight:700;">${opts.deductionTotal}</span>`)}
      `)}
      <div style="background:${returnedColor === '#1A7A35' ? '#E8F8EC' : '#F5F5F7'};border-radius:12px;padding:18px 22px;display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
        <span style="font-size:15px;font-weight:600;color:#1D1D1F;">Monto devuelto</span>
        <span style="font-size:26px;font-weight:800;color:${returnedColor};letter-spacing:-0.5px;">${opts.returnedAmount}</span>
      </div>
      <p style="font-size:12px;color:#AEAEB2;text-align:center;margin:18px 0 0;line-height:1.5;">Este es el recibo oficial de resolución de tu depósito emitido por LoLô Co-Living. Guárdalo como comprobante.</p>
    `);
  }

  bookingConfirmHtml(opts: { firstName: string; resource: string; date: string; block: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Reserva confirmada</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola ${opts.firstName}, tu reserva de área común ha sido confirmada.</p>
      <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;">
        <p style="font-size:12px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.07em;margin:0 0 10px;">Detalle de la reserva</p>
        <p style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 6px;">${opts.resource}</p>
        <p style="font-size:14px;color:#6E6E73;margin:0;">${opts.date} · ${opts.block}</p>
      </div>
      ${successBadge('Reserva activa — recuerda respetar el horario')}
    `);
  }

  visitRequestedHtml(opts: { adminName: string; residentName: string; visitorName: string; room: string; property: string; scheduledAt: string; adminUrl: string; phone?: string; vehicle?: string; plate?: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">Nueva solicitud de visita</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola ${opts.adminName}, <b style="color:#1D1D1F;">${opts.residentName}</b> (${opts.room}) solicita una visita que requiere tu aprobación.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Visitante</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;">${opts.visitorName}</td></tr>
        ${row('Residente', opts.residentName)}
        ${row('Habitación', opts.room)}
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Llegada</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#0071E3;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.scheduledAt}</td></tr>
        ${opts.phone ? row('Teléfono', opts.phone) : ''}
        ${opts.vehicle ? row('Vehículo', `${opts.vehicle}${opts.plate ? ` · ${opts.plate}` : ''}`) : ''}
      `)}
      ${cta(opts.adminUrl, 'Aprobar o rechazar →')}
    `);
  }

  visitApprovedHtml(opts: { firstName: string; visitorName: string; scheduledAt: string; scheduledEndAt: string; property: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Visita aprobada</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola ${opts.firstName}, tu solicitud de visita fue aprobada.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Visitante</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;">${opts.visitorName}</td></tr>
        ${row('Propiedad', opts.property)}
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Llegada</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#3DAA6E;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.scheduledAt}</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Salida antes de</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#FF3B30;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.scheduledEndAt}</td></tr>
      `)}
      <div style="background:#FFF5E6;border-radius:10px;padding:14px 18px;border:1px solid rgba(255,149,0,0.2);margin-top:4px;">
        <p style="font-size:13px;color:#B86A00;margin:0;line-height:1.5;">Recuerda a tu visitante respetar el horario de salida. Recibirás un recordatorio 10 minutos antes.</p>
      </div>
    `);
  }

  visitRejectedHtml(opts: { firstName: string; visitorName: string; scheduledAt: string; reason?: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Visita no aprobada</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola ${opts.firstName}, tu solicitud de visita no pudo ser aprobada en esta ocasión.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Visitante</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#1D1D1F;text-align:right;">${opts.visitorName}</td></tr>
        ${row('Fecha solicitada', opts.scheduledAt)}
        ${opts.reason ? row('Motivo', `<span style="color:#FF3B30;">${opts.reason}</span>`) : ''}
      `)}
      <p style="font-size:13px;color:#AEAEB2;margin:16px 0 0;line-height:1.5;">Comunícate directamente con la administración para más información.</p>
    `);
  }

  contractSentHtml(opts: { name: string; contractNumber: string; startDate: string; endDate: string; rent: string; portalUrl: string }): string {
    return wrap(`
      <h1 style="font-size:22px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Contrato listo para firmar</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola <b style="color:#1D1D1F;">${opts.name}</b>, tu contrato de arrendamiento está listo. Por favor revísalo y fírmalo desde tu portal.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;">Contrato</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#1D1D1F;text-align:right;">${opts.contractNumber}</td></tr>
        ${row('Inicio', opts.startDate)}
        ${row('Vencimiento', opts.endDate)}
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Renta mensual</td><td style="padding:8px 0;font-size:18px;font-weight:800;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.rent}/mes</td></tr>
      `)}
      ${cta(opts.portalUrl, 'Revisar y firmar contrato')}
      <p style="font-size:12px;color:#AEAEB2;text-align:center;margin:12px 0 0;line-height:1.5;">Al firmar, aceptas los términos del contrato bajo el Electronic Signatures in Global and National Commerce Act (ESIGN Act, 15 U.S.C. §7001).</p>
    `);
  }

  contractSignedResidentHtml(opts: { name: string; contractNumber: string; startDate: string; endDate: string; rent: string; signedAt: string; signerIp: string; portalUrl: string }): string {
    return wrap(`
      <h1 style="font-size:22px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Contrato firmado</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Hola <b style="color:#1D1D1F;">${opts.name}</b>, registramos la firma electrónica de tu contrato. Guarda este correo como comprobante.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:11px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.07em;" colspan="2">Registro de firma electrónica</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Contrato</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.contractNumber}</td></tr>
        ${row('Período', `${opts.startDate} – ${opts.endDate}`)}
        ${row('Renta mensual', `${opts.rent}/mes`)}
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Firmado el</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#3DAA6E;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.signedAt}</td></tr>
        ${row('IP registrada', `<span style="font-size:12px;color:#AEAEB2;">${opts.signerIp}</span>`)}
      `)}
      ${successBadge('Firma electrónica válida bajo el ESIGN Act (15 U.S.C. §7001)')}
      ${cta(`${opts.portalUrl}/portal/contrato`, 'Ver mi contrato')}
    `);
  }

  contractSignedAdminHtml(opts: { residentName: string; residentEmail: string; contractNumber: string; startDate: string; endDate: string; rent: string; signedAt: string; signerIp: string; signerUserAgent: string; adminUrl: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 4px;letter-spacing:-0.3px;">Contrato firmado por residente</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Registro de auditoría automático.</p>
      ${card(`
        <tr><td style="padding:8px 0;font-size:11px;font-weight:700;color:#AEAEB2;text-transform:uppercase;letter-spacing:0.07em;" colspan="2">Auditoría ESIGN</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Residente</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#1D1D1F;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.residentName}</td></tr>
        ${row('Email firmante', opts.residentEmail)}
        ${row('Contrato', opts.contractNumber)}
        ${row('Período', `${opts.startDate} – ${opts.endDate}`)}
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Renta</td><td style="padding:8px 0;font-size:14px;font-weight:700;color:#3DAA6E;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.rent}/mes</td></tr>
        <tr><td style="padding:8px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Firmado el</td><td style="padding:8px 0;font-size:14px;font-weight:600;color:#3DAA6E;text-align:right;border-top:1px solid rgba(0,0,0,0.06);">${opts.signedAt}</td></tr>
        ${row('IP', `<span style="font-size:12px;color:#AEAEB2;">${opts.signerIp}</span>`)}
        <tr><td style="padding:6px 0;font-size:13px;color:#6E6E73;border-top:1px solid rgba(0,0,0,0.06);">Dispositivo</td><td style="padding:6px 0;font-size:11px;color:#AEAEB2;text-align:right;border-top:1px solid rgba(0,0,0,0.06);max-width:200px;word-break:break-all;">${opts.signerUserAgent.slice(0, 80)}</td></tr>
      `)}
      ${cta(opts.adminUrl, 'Ver contrato en admin')}
    `);
  }

  visitReminderHtml(opts: { visitorName: string; scheduledEndAt: string }): string {
    return wrap(`
      <h1 style="font-size:20px;font-weight:700;color:#1D1D1F;margin:0 0 8px;letter-spacing:-0.3px;">Recordatorio de salida</h1>
      <p style="font-size:14px;color:#6E6E73;line-height:1.6;margin:0 0 20px;">Tu visitante <b style="color:#1D1D1F;">${opts.visitorName}</b> debe salir en los próximos <b>10 minutos</b>.</p>
      <div style="background:#F5F5F7;border-radius:12px;padding:18px 20px;text-align:center;margin-bottom:16px;">
        <p style="font-size:12px;color:#AEAEB2;margin:0 0 6px;text-transform:uppercase;letter-spacing:0.07em;">Hora límite</p>
        <p style="font-size:28px;font-weight:800;color:#FF3B30;margin:0;letter-spacing:-0.5px;">${opts.scheduledEndAt}</p>
      </div>
      <div style="background:#FFF1F0;border-radius:10px;padding:14px 18px;border:1px solid rgba(255,59,48,0.15);">
        <p style="font-size:13px;color:#D1120A;margin:0;line-height:1.5;">Por favor recuérdale a tu visita que es hora de retirarse. El cumplimiento de los horarios es parte de las normas de convivencia.</p>
      </div>
    `);
  }
}
