import * as nodemailer from 'nodemailer';

export interface NotificationPayload {
  userId: string;
  email?: string;
  phone?: string;
  title: string;
  message: string;
}

export interface NotificationChannelAdapter {
  send(payload: NotificationPayload): Promise<boolean>;
}

export class AppChannelAdapter implements NotificationChannelAdapter {
  async send(): Promise<boolean> {
    return true; // in-app: delivered by virtue of the row existing
  }
}

/** Sends via SMTP when env vars are present; falls back to console.log in dev. */
export class EmailChannelAdapter implements NotificationChannelAdapter {
  private transporter: nodemailer.Transporter | null = null;
  private readonly from: string;

  constructor() {
    this.from = process.env.SMTP_FROM ?? 'coliving <no-reply@coliving.app>';
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
    if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT ? parseInt(SMTP_PORT, 10) : 587,
        secure: (SMTP_PORT ?? '587') === '465',
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      });
    }
  }

  async send(payload: NotificationPayload): Promise<boolean> {
    if (!payload.email) return false;

    if (!this.transporter) {
      console.log(`[email:dev] -> ${payload.email}: ${payload.title}\n${payload.message}`);
      return true;
    }

    try {
      await this.transporter.sendMail({
        from: this.from,
        to: payload.email,
        subject: payload.title,
        text: payload.message,
        html: buildHtmlEmail(payload.title, payload.message),
      });
      return true;
    } catch (err) {
      console.error(`[email] failed to send to ${payload.email}:`, err);
      return false;
    }
  }
}

export class SmsChannelAdapter implements NotificationChannelAdapter {
  async send(payload: NotificationPayload): Promise<boolean> {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_SMS_FROM;
    const to = payload.phone;

    if (!sid || !token || !from || !to) {
      console.log(`[sms:skip] no phone/creds — user ${payload.userId}: ${payload.title}`);
      return false;
    }

    try {
      const auth = Buffer.from(`${sid}:${token}`).toString('base64');
      const body = `LoLô Co-Living: ${payload.message}`;
      const resp = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: 'POST',
          headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ From: from, To: to, Body: body }),
        },
      );
      return resp.ok;
    } catch (err) {
      console.error(`[sms] failed to send to ${to}:`, err);
      return false;
    }
  }
}

function buildHtmlEmail(title: string, message: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif;background:#F5F5F7;margin:0;padding:24px}
  .card{background:#fff;border-radius:16px;padding:32px;max-width:480px;margin:0 auto;box-shadow:0 4px 12px rgba(0,0,0,.08)}
  h1{font-size:20px;font-weight:700;color:#1C1C1E;margin:0 0 12px}
  p{font-size:15px;color:#636366;line-height:1.5;margin:0}
  .footer{margin-top:24px;font-size:12px;color:#AEAEB2;text-align:center}
</style></head>
<body>
  <div class="card">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <div class="footer">coliving · ${new Date().getFullYear()}</div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
