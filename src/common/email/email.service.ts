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
}
