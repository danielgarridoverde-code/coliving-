import { Injectable, Logger } from '@nestjs/common';

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  from?: string;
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
    return `
<div style="font-family:'Poppins',sans-serif;max-width:560px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:22px;font-weight:800;margin:0;">¡Bienvenido, ${firstName}!</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Tu cuenta ha sido creada. Haz clic en el botón de abajo para activarla y elegir tu PIN de acceso.</p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${claimUrl}" style="display:inline-block;background:#5BAA9D;color:#fff;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;">Activar mi cuenta</a>
    </div>
    <p style="color:#8FA0B0;font-size:12px;line-height:1.5;margin:0;">Este enlace es válido por 30 días. Si no esperabas este correo, ignóralo.</p>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  pinResetHtml(firstName: string, resetUrl: string): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:560px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:22px;font-weight:800;margin:0;">Cambiar PIN</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Hola ${firstName}, recibimos una solicitud para cambiar tu PIN de acceso.</p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${resetUrl}" style="display:inline-block;background:#E07A5F;color:#fff;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;">Cambiar mi PIN</a>
    </div>
    <p style="color:#8FA0B0;font-size:12px;line-height:1.5;margin:0;">Este enlace es válido por 2 horas. Si no solicitaste este cambio, ignora este correo.</p>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  paymentReportedHtml(opts: { firstName: string; lastName: string; room: string; amount: string; method: string; reference: string; adminUrl: string; paymentId: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:580px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">💰 Nuevo reporte de pago</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;"><b>${opts.firstName} ${opts.lastName}</b> (${opts.room}) reportó haber realizado un pago. Por favor confírmalo en el panel de administración.</p>
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;">Residente</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;">${opts.firstName} ${opts.lastName}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Habitación</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.room}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Monto</td><td style="padding:6px 0;font-size:16px;font-weight:800;color:#3DAA6E;text-align:right;border-top:1px solid #F0EBE5;">${opts.amount}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Método</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.method}</td></tr>
        ${opts.reference ? `<tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Referencia</td><td style="padding:6px 0;font-size:13px;color:#5A6A7A;text-align:right;border-top:1px solid #F0EBE5;">${opts.reference}</td></tr>` : ''}
      </table>
    </div>
    <div style="text-align:center;">
      <a href="${opts.adminUrl}" style="display:inline-block;background:#5BAA9D;color:#fff;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;">Confirmar pago en admin →</a>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  receiptHtml(opts: { firstName: string; lastName: string; room: string; property: string; contractNumber: string; amount: string; method: string; paymentDate: string; confirmedAt: string; receiptNumber: string; period: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:580px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;">
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
      <div>
        <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 4px;">LoLô Co-Living · Smyrna, TN</p>
        <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">Recibo de Pago</h1>
      </div>
      <div style="text-align:right;">
        <p style="color:rgba(255,255,255,.5);font-size:11px;margin:0 0 2px;">No. recibo</p>
        <p style="color:#fff;font-size:15px;font-weight:700;margin:0;">${opts.receiptNumber}</p>
      </div>
    </div>
  </div>
  <div style="padding:28px 32px;">
    <div style="background:#fff;border-radius:12px;padding:20px 24px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <p style="font-size:11px;font-weight:700;color:#8FA0B0;letter-spacing:.07em;text-transform:uppercase;margin:0 0 14px;">Detalles del residente</p>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;">Nombre</td><td style="padding:5px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;">${opts.firstName} ${opts.lastName}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Propiedad</td><td style="padding:5px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.property}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Habitación</td><td style="padding:5px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.room}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Contrato</td><td style="padding:5px 0;font-size:13px;color:#5A6A7A;text-align:right;border-top:1px solid #F0EBE5;">${opts.contractNumber}</td></tr>
      </table>
    </div>
    <div style="background:#fff;border-radius:12px;padding:20px 24px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <p style="font-size:11px;font-weight:700;color:#8FA0B0;letter-spacing:.07em;text-transform:uppercase;margin:0 0 14px;">Concepto del pago</p>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;">Período</td><td style="padding:5px 0;font-size:14px;color:#1F3A5F;text-align:right;">${opts.period}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Fecha de pago</td><td style="padding:5px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.paymentDate}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Método</td><td style="padding:5px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.method}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Confirmado</td><td style="padding:5px 0;font-size:14px;color:#5A6A7A;text-align:right;border-top:1px solid #F0EBE5;">${opts.confirmedAt}</td></tr>
      </table>
      <div style="margin-top:16px;padding-top:16px;border-top:2px solid #F0EBE5;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:16px;font-weight:700;color:#1F3A5F;">Total pagado</span>
        <span style="font-size:24px;font-weight:800;color:#3DAA6E;">${opts.amount}</span>
      </div>
    </div>
    <div style="background:#E8F8EC;border-radius:12px;padding:14px 20px;border:1.5px solid rgba(52,199,89,.2);text-align:center;">
      <p style="margin:0;font-size:14px;font-weight:700;color:#1A7A35;">✅ Pago confirmado por LoLô Co-Living</p>
      <p style="margin:4px 0 0;font-size:12px;color:#3DAA6E;">Guarda este recibo como comprobante de tu pago.</p>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com · Smyrna, TN</p>
  </div>
</div>`;
  }

  bookingConfirmHtml(opts: { firstName: string; resource: string; date: string; block: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:560px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">✓ Reserva confirmada</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 16px;">Hola ${opts.firstName}, tu reserva ha sido confirmada:</p>
    <div style="background:#fff;border-radius:12px;padding:16px 20px;border:1.5px solid rgba(31,58,95,.08);">
      <p style="margin:0 0 6px;font-size:13px;color:#8FA0B0;text-transform:uppercase;letter-spacing:.07em;">Área</p>
      <p style="margin:0;font-size:16px;font-weight:700;color:#1F3A5F;">${opts.resource}</p>
      <p style="margin:8px 0 0;font-size:13px;color:#8FA0B0;">${opts.date} · ${opts.block}</p>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  visitRequestedHtml(opts: { adminName: string; residentName: string; visitorName: string; room: string; property: string; scheduledAt: string; adminUrl: string; phone?: string; vehicle?: string; plate?: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:580px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">🔔 Nueva solicitud de visita</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Hola ${opts.adminName}, <b>${opts.residentName}</b> (${opts.room}) ha solicitado una visita que requiere tu aprobación.</p>
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;">Visitante</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#1F3A5F;text-align:right;">${opts.visitorName}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Residente</td><td style="padding:6px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.residentName}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Habitación</td><td style="padding:6px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.room}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Fecha de llegada</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#E07A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.scheduledAt}</td></tr>
        ${opts.phone ? `<tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Teléfono visitante</td><td style="padding:6px 0;font-size:13px;color:#5A6A7A;text-align:right;border-top:1px solid #F0EBE5;">${opts.phone}</td></tr>` : ''}
        ${opts.vehicle ? `<tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Vehículo</td><td style="padding:6px 0;font-size:13px;color:#5A6A7A;text-align:right;border-top:1px solid #F0EBE5;">${opts.vehicle}${opts.plate ? ` · ${opts.plate}` : ''}</td></tr>` : ''}
      </table>
    </div>
    <div style="text-align:center;">
      <a href="${opts.adminUrl}" style="display:inline-block;background:#5BAA9D;color:#fff;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;">Aprobar o rechazar visita →</a>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  visitApprovedHtml(opts: { firstName: string; visitorName: string; scheduledAt: string; scheduledEndAt: string; property: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:580px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">✅ Visita aprobada</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Hola ${opts.firstName}, tu solicitud de visita fue aprobada por la administración.</p>
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;">Visitante</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#1F3A5F;text-align:right;">${opts.visitorName}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Propiedad</td><td style="padding:6px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.property}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Llegada</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#3DAA6E;text-align:right;border-top:1px solid #F0EBE5;">${opts.scheduledAt}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Salida antes de</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#E07A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.scheduledEndAt}</td></tr>
      </table>
    </div>
    <div style="background:#E8F8EC;border-radius:12px;padding:14px 20px;border:1.5px solid rgba(52,199,89,.2);">
      <p style="margin:0;font-size:13px;color:#1A7A35;line-height:1.5;">Por favor recuerda a tu visitante respetar el horario de salida. Recibirás un recordatorio 10 minutos antes de la hora límite.</p>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  visitRejectedHtml(opts: { firstName: string; visitorName: string; scheduledAt: string; reason?: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:580px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">Solicitud de visita no aprobada</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Hola ${opts.firstName}, lamentamos informarte que tu solicitud de visita no pudo ser aprobada en esta ocasión.</p>
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;">Visitante</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#1F3A5F;text-align:right;">${opts.visitorName}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Fecha solicitada</td><td style="padding:6px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.scheduledAt}</td></tr>
        ${opts.reason ? `<tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Motivo</td><td style="padding:6px 0;font-size:13px;color:#C05040;text-align:right;border-top:1px solid #F0EBE5;">${opts.reason}</td></tr>` : ''}
      </table>
    </div>
    <p style="color:#8FA0B0;font-size:13px;line-height:1.5;margin:0;">Si tienes alguna duda, comunícate directamente con la administración de tu propiedad.</p>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }

  contractSentHtml(opts: { name: string; contractNumber: string; startDate: string; endDate: string; rent: string; portalUrl: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:560px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:22px;font-weight:800;margin:0;">Contrato listo para firmar</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Hola <b>${opts.name}</b>, tu contrato de arrendamiento está listo. Por favor revísalo y fírmalo desde tu portal.</p>
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;">Contrato</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;">${opts.contractNumber}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Inicio</td><td style="padding:6px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.startDate}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Vencimiento</td><td style="padding:6px 0;font-size:14px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.endDate}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Renta mensual</td><td style="padding:6px 0;font-size:16px;font-weight:800;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.rent}/mes</td></tr>
      </table>
    </div>
    <div style="text-align:center;margin:24px 0;">
      <a href="${opts.portalUrl}" style="display:inline-block;background:#007AFF;color:#fff;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;">Revisar y firmar contrato</a>
    </div>
    <p style="color:#8FA0B0;font-size:12px;line-height:1.5;margin:0;">Al firmar, aceptas los términos del contrato y consientes el uso de firma electrónica de conformidad con el Electronic Signatures in Global and National Commerce Act (ESIGN Act, 15 U.S.C. §7001).</p>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© LoLô Co-Living · admin@lolocoliving.com · Smyrna, TN 37167</p>
  </div>
</div>`;
  }

  contractSignedResidentHtml(opts: { name: string; contractNumber: string; startDate: string; endDate: string; rent: string; signedAt: string; signerIp: string; portalUrl: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:560px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Smyrna, TN</p>
    <h1 style="color:#fff;font-size:22px;font-weight:800;margin:0;">Contrato firmado</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Hola <b>${opts.name}</b>, hemos registrado la firma electrónica de tu contrato. Guarda este correo como comprobante.</p>
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <p style="font-size:11px;font-weight:700;color:#8FA0B0;letter-spacing:.07em;text-transform:uppercase;margin:0 0 14px;">Registro de firma electrónica</p>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;">Contrato</td><td style="padding:6px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;">${opts.contractNumber}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Período</td><td style="padding:6px 0;font-size:13px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.startDate} – ${opts.endDate}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Renta mensual</td><td style="padding:6px 0;font-size:14px;font-weight:700;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.rent}/mes</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Firmado el</td><td style="padding:6px 0;font-size:13px;color:#3DAA6E;font-weight:600;text-align:right;border-top:1px solid #F0EBE5;">${opts.signedAt}</td></tr>
        <tr><td style="padding:6px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">IP registrada</td><td style="padding:6px 0;font-size:12px;color:#8FA0B0;text-align:right;border-top:1px solid #F0EBE5;">${opts.signerIp}</td></tr>
      </table>
    </div>
    <div style="background:#E8F8EC;border-radius:12px;padding:14px 20px;border:1.5px solid rgba(52,199,89,.2);text-align:center;margin-bottom:20px;">
      <p style="margin:0;font-size:14px;font-weight:700;color:#1A7A35;">Firma electrónica válida bajo el ESIGN Act (15 U.S.C. §7001)</p>
    </div>
    <div style="text-align:center;">
      <a href="${opts.portalUrl}/portal/contrato" style="display:inline-block;background:#5BAA9D;color:#fff;padding:12px 28px;border-radius:12px;font-size:14px;font-weight:700;text-decoration:none;">Ver mi contrato</a>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© LoLô Co-Living · admin@lolocoliving.com · Smyrna, TN 37167</p>
  </div>
</div>`;
  }

  contractSignedAdminHtml(opts: { residentName: string; residentEmail: string; contractNumber: string; startDate: string; endDate: string; rent: string; signedAt: string; signerIp: string; signerUserAgent: string; adminUrl: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:580px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#1F3A5F;padding:28px 32px;text-align:center;">
    <p style="color:#5BAA9D;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living · Admin</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">Contrato firmado por residente</h1>
  </div>
  <div style="padding:28px 32px;">
    <div style="background:#fff;border-radius:12px;padding:18px 20px;border:1.5px solid rgba(31,58,95,.08);margin-bottom:20px;">
      <p style="font-size:11px;font-weight:700;color:#8FA0B0;letter-spacing:.07em;text-transform:uppercase;margin:0 0 14px;">Registro de auditoría ESIGN</p>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;">Residente</td><td style="padding:5px 0;font-size:14px;font-weight:700;color:#1F3A5F;text-align:right;">${opts.residentName}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Email firmante</td><td style="padding:5px 0;font-size:13px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.residentEmail}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Contrato</td><td style="padding:5px 0;font-size:14px;font-weight:600;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.contractNumber}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Período</td><td style="padding:5px 0;font-size:13px;color:#1F3A5F;text-align:right;border-top:1px solid #F0EBE5;">${opts.startDate} – ${opts.endDate}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Renta</td><td style="padding:5px 0;font-size:14px;font-weight:700;color:#3DAA6E;text-align:right;border-top:1px solid #F0EBE5;">${opts.rent}/mes</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Firmado el</td><td style="padding:5px 0;font-size:13px;font-weight:600;color:#3DAA6E;text-align:right;border-top:1px solid #F0EBE5;">${opts.signedAt}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">IP</td><td style="padding:5px 0;font-size:12px;color:#636366;text-align:right;border-top:1px solid #F0EBE5;">${opts.signerIp}</td></tr>
        <tr><td style="padding:5px 0;font-size:13px;color:#8FA0B0;border-top:1px solid #F0EBE5;">Dispositivo</td><td style="padding:5px 0;font-size:11px;color:#8FA0B0;text-align:right;border-top:1px solid #F0EBE5;max-width:200px;word-break:break-all;">${opts.signerUserAgent.slice(0, 80)}</td></tr>
      </table>
    </div>
    <div style="text-align:center;">
      <a href="${opts.adminUrl}" style="display:inline-block;background:#5BAA9D;color:#fff;padding:14px 32px;border-radius:12px;font-size:15px;font-weight:700;text-decoration:none;">Ver contrato en admin</a>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© LoLô Co-Living · Registro automático — no responder</p>
  </div>
</div>`;
  }

  visitReminderHtml(opts: { visitorName: string; scheduledEndAt: string }): string {
    return `
<div style="font-family:'Poppins',sans-serif;max-width:560px;margin:auto;background:#F7F3EF;border-radius:16px;overflow:hidden;">
  <div style="background:#E07A5F;padding:28px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.7);font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;margin:0 0 6px;">LoLô Co-Living</p>
    <h1 style="color:#fff;font-size:20px;font-weight:800;margin:0;">⏰ Recordatorio de salida</h1>
  </div>
  <div style="padding:28px 32px;">
    <p style="color:#5A6A7A;font-size:14px;line-height:1.6;margin:0 0 20px;">Tu visitante <b>${opts.visitorName}</b> debe salir en los próximos <b>10 minutos</b>.</p>
    <div style="background:#fff;border-radius:12px;padding:16px 20px;border:1.5px solid rgba(31,58,95,.08);text-align:center;margin-bottom:20px;">
      <p style="margin:0 0 4px;font-size:13px;color:#8FA0B0;">Hora límite de salida</p>
      <p style="margin:0;font-size:22px;font-weight:800;color:#E07A5F;">${opts.scheduledEndAt}</p>
    </div>
    <div style="background:#FDF0EC;border-radius:12px;padding:14px 20px;border:1.5px solid rgba(224,122,95,.2);">
      <p style="margin:0;font-size:13px;color:#C05040;line-height:1.5;">Por favor recuérdale a tu visita que es hora de retirarse. El cumplimiento de los horarios es parte de las normas de convivencia de la comunidad.</p>
    </div>
  </div>
  <div style="background:#1F3A5F;padding:14px 32px;text-align:center;">
    <p style="color:rgba(255,255,255,.4);font-size:11px;margin:0;">© 2025 LoLô Co-Living · admin@lolocoliving.com</p>
  </div>
</div>`;
  }
}
