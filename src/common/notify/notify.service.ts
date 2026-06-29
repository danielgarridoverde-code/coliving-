import { Injectable, Logger } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';

export interface NotifyPayload {
  companyId: string;
  userId: string;
  title: string;
  message: string;
  type?: string;
  email?: string;
}

@Injectable()
export class NotifyService {
  private readonly logger = new Logger(NotifyService.name);

  constructor(private readonly db: DatabaseService) {}

  async send(payload: NotifyPayload): Promise<void> {
    try {
      await this.db.withSystemClient(async (client) => {
        await client.query(`SET LOCAL app.company_id = '${payload.companyId}'`);
        await client.query(
          `INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
           VALUES ($1,$2,$3,$4,$5,'IN_APP','PENDING',now())`,
          [payload.companyId, payload.userId, payload.title, payload.message, payload.type ?? 'GENERAL'],
        );
      });
    } catch (err) {
      this.logger.error(`Failed to insert notification: ${(err as Error).message}`);
    }

    if (payload.email) {
      this.sendEmail(payload.email, payload.title, payload.message).catch(
        (e: Error) => this.logger.error(`Email failed: ${e.message}`),
      );
    }
  }

  /** Resolve resident → user and fire notification + optional email. Call inside a DB transaction. */
  async notifyResidentViaClient(
    client: PoolClient,
    opts: { companyId: string; residentId: string; title: string; message: string; type?: string },
  ): Promise<void> {
    const { rows } = await client.query(
      `SELECT u.id AS user_id, u.email FROM residents r JOIN users u ON u.id = r.user_id WHERE r.id = $1`,
      [opts.residentId],
    );
    if (!rows[0]) return;
    const { user_id, email } = rows[0];

    await client.query(
      `INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
       VALUES ($1,$2,$3,$4,$5,'IN_APP','PENDING',now())`,
      [opts.companyId, user_id, opts.title, opts.message, opts.type ?? 'GENERAL'],
    );

    if (email) {
      this.sendEmail(email as string, opts.title, opts.message).catch(
        (e: Error) => this.logger.error(`Email failed: ${e.message}`),
      );
    }
  }

  private async sendEmail(to: string, subject: string, body: string): Promise<void> {
    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(`[EMAIL → ${to}]\nSubject: ${subject}\n${body}`);
      return;
    }
    this.logger.warn(`Email not sent to ${to} — SMTP not configured`);
  }
}
