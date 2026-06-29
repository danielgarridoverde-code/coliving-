"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SmsChannelAdapter = exports.EmailChannelAdapter = exports.AppChannelAdapter = void 0;
const nodemailer = __importStar(require("nodemailer"));
class AppChannelAdapter {
    async send() {
        return true; // in-app: delivered by virtue of the row existing
    }
}
exports.AppChannelAdapter = AppChannelAdapter;
/** Sends via SMTP when env vars are present; falls back to console.log in dev. */
class EmailChannelAdapter {
    constructor() {
        this.transporter = null;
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
    async send(payload) {
        if (!payload.email)
            return false;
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
        }
        catch (err) {
            console.error(`[email] failed to send to ${payload.email}:`, err);
            return false;
        }
    }
}
exports.EmailChannelAdapter = EmailChannelAdapter;
class SmsChannelAdapter {
    async send(payload) {
        console.log(`[sms] -> user ${payload.userId}: ${payload.title}`);
        return true;
    }
}
exports.SmsChannelAdapter = SmsChannelAdapter;
function buildHtmlEmail(title, message) {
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
function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
//# sourceMappingURL=notification-channel.interface.js.map