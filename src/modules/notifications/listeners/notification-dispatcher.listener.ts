import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Pool, PoolClient } from 'pg';
import { NOTIF_PG_POOL } from '../../../common/database/database.module';
import { DomainEvent, EventEnvelope } from '../../../common/events/domain-events';
import {
  AppChannelAdapter,
  EmailChannelAdapter,
  SmsChannelAdapter,
  NotificationChannelAdapter,
  NotificationPayload,
} from '../channels/notification-channel.interface';

type Priority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

const EVENT_PRIORITY: Partial<Record<DomainEvent, Priority>> = {
  // Applicant flow — full SMS coverage
  [DomainEvent.PROSPECT_CREATED]: 'MEDIUM',
  [DomainEvent.PROSPECT_SCORED]: 'HIGH',
  [DomainEvent.PROSPECT_VISIT_SCHEDULED]: 'CRITICAL',
  [DomainEvent.PROSPECT_VISIT_COMPLETED]: 'MEDIUM',
  [DomainEvent.PROSPECT_APPROVED]: 'CRITICAL',
  [DomainEvent.PROSPECT_REJECTED]: 'CRITICAL',
  [DomainEvent.CANDIDATE_INVITED]: 'CRITICAL',
  // Contracts — SMS on key milestones
  [DomainEvent.CONTRACT_SENT]: 'CRITICAL',
  [DomainEvent.CONTRACT_ACTIVATED]: 'HIGH',
  [DomainEvent.RENEWAL_WINDOW_OPENED]: 'CRITICAL',
  [DomainEvent.NON_RENEWAL_DECLARED]: 'HIGH',
  // Payments — SMS for reminders and overdue
  [DomainEvent.PAYMENT_OBLIGATION_CREATED]: 'MEDIUM',
  [DomainEvent.PAYMENT_DUE_REMINDER]: 'CRITICAL',
  [DomainEvent.PAYMENT_OBLIGATION_OVERDUE]: 'CRITICAL',
  [DomainEvent.PAYMENT_RECEIVED]: 'LOW',
  // Operations
  [DomainEvent.WARNING_ISSUED]: 'HIGH',
  [DomainEvent.PENALTY_CREATED]: 'CRITICAL',
  [DomainEvent.TICKET_ASSIGNED]: 'MEDIUM',
  [DomainEvent.TICKET_SLA_BREACHED]: 'CRITICAL',
  [DomainEvent.PREMIUM_PRIORITY_OFFERED]: 'HIGH',
  [DomainEvent.VISIT_ARRIVED]: 'MEDIUM',
  [DomainEvent.INSIGHT_GENERATED]: 'MEDIUM',
};

function channelsFor(priority: Priority): Array<'APP' | 'SMS' | 'EMAIL'> {
  if (priority === 'CRITICAL') return ['APP', 'SMS', 'EMAIL'];
  if (priority === 'HIGH') return ['APP', 'EMAIL'];
  return ['APP'];
}

const TEMPLATES: Partial<Record<DomainEvent, (payload: Record<string, unknown>) => { title: string; message: string }>> = {
  // Applicant flow
  [DomainEvent.PROSPECT_CREATED]: () => ({
    title: 'Solicitud recibida',
    message: 'Hemos recibido tu solicitud. La revisaremos y te contactaremos pronto.',
  }),
  [DomainEvent.PROSPECT_SCORED]: (p) => ({
    title: p['qualified'] ? 'Perfil calificado' : 'Solicitud en lista de espera',
    message: p['qualified']
      ? 'Tu perfil cumple con nuestros criterios. Pronto recibirás más información.'
      : 'Tu solicitud quedó en lista de espera. Te avisaremos cuando haya disponibilidad.',
  }),
  [DomainEvent.PROSPECT_VISIT_SCHEDULED]: (p) => ({
    title: 'Entrevista confirmada',
    message: `Tu entrevista está confirmada para el ${p['slot_datetime'] ?? '—'}. Te esperamos en lolocoliving.com para más detalles.`,
  }),
  [DomainEvent.PROSPECT_VISIT_COMPLETED]: () => ({
    title: 'Entrevista completada',
    message: 'Gracias por tu tiempo. Evaluaremos tu perfil y te contactaremos con nuestra decisión.',
  }),
  [DomainEvent.PROSPECT_APPROVED]: () => ({
    title: '¡Bienvenido a LoLô! 🎉',
    message: 'Tu solicitud fue aprobada. Revisa tu portal para firmar tu contrato y comenzar tu estadía.',
  }),
  [DomainEvent.PROSPECT_REJECTED]: () => ({
    title: 'Resultado de tu solicitud',
    message: 'Lamentablemente tu solicitud no fue aprobada en este momento. Gracias por tu interés en LoLô Co-Living.',
  }),
  [DomainEvent.CANDIDATE_INVITED]: () => ({
    title: 'Invitación a LoLô Co-Living',
    message: 'Has sido invitado a unirte a nuestro coliving. Ingresa a tu portal para completar el proceso.',
  }),
  [DomainEvent.PAYMENT_OBLIGATION_CREATED]: (p) => ({
    title: 'Nuevo cargo generado',
    message: `Se ha generado un cargo de $${p['amount_due'] ?? '—'} con vencimiento el ${p['due_date'] ?? '—'}.`,
  }),
  [DomainEvent.PAYMENT_OBLIGATION_OVERDUE]: (p) => ({
    title: '⚠️ Pago vencido',
    message: `Tu pago con vencimiento el ${p['due_date'] ?? '—'} está vencido. Contáctanos para regularizar tu situación.`,
  }),
  [DomainEvent.PAYMENT_DUE_REMINDER]: (p) => ({
    title: 'Recordatorio de pago',
    message: `Tu pago de $${p['amount_due'] ?? '—'} vence el ${p['due_date'] ?? '—'}. Recuerda realizarlo a tiempo.`,
  }),
  [DomainEvent.PAYMENT_RECEIVED]: (p) => ({
    title: 'Pago recibido ✓',
    message: `Hemos recibido tu pago de $${p['amount'] ?? '—'}. ¡Gracias!`,
  }),
  [DomainEvent.CONTRACT_SENT]: () => ({
    title: 'Contrato listo para firmar',
    message: 'Tu contrato de arrendamiento está listo. Ingresa a tu portal para revisarlo y firmarlo.',
  }),
  [DomainEvent.CONTRACT_ACTIVATED]: () => ({
    title: 'Contrato activado',
    message: '¡Bienvenido! Tu contrato está activo. Ya puedes acceder a todos los servicios de tu coliving.',
  }),
  [DomainEvent.RENEWAL_WINDOW_OPENED]: (p) => ({
    title: 'Tu contrato está por vencer',
    message: `Tu contrato vence el ${p['end_date'] ?? '—'}. Ingresa a tu portal para indicar si deseas renovar.`,
  }),
  [DomainEvent.NON_RENEWAL_DECLARED]: () => ({
    title: 'No renovación registrada',
    message: 'Hemos registrado que no renovarás tu contrato. Si esto es un error, contacta al administrador.',
  }),
  [DomainEvent.WARNING_ISSUED]: () => ({
    title: 'Aviso del administrador',
    message: 'El administrador ha emitido un aviso. Ingresa a tu portal para verlo.',
  }),
  [DomainEvent.PENALTY_CREATED]: (p) => ({
    title: 'Cargo por penalización',
    message: `Se ha registrado un cargo de $${p['amount'] ?? '—'} por: ${p['reason'] ?? 'incumplimiento de reglamento'}.`,
  }),
  [DomainEvent.TICKET_ASSIGNED]: () => ({
    title: 'Ticket asignado',
    message: 'Tu reporte ha sido asignado a un técnico. Recibirás una actualización cuando sea resuelto.',
  }),
};

function renderTemplate(envelope: EventEnvelope): { title: string; message: string } {
  const tpl = TEMPLATES[envelope.event_type];
  if (tpl) return tpl(envelope.payload as Record<string, unknown>);
  const label = envelope.event_type.replace(/([A-Z])/g, ' $1').trim();
  return { title: label, message: `Evento: ${envelope.event_type} — ${envelope.occurred_at}` };
}

@Injectable()
export class NotificationDispatcherListener {
  private readonly logger = new Logger(NotificationDispatcherListener.name);
  private readonly adapters: Record<'APP' | 'SMS' | 'EMAIL', NotificationChannelAdapter> = {
    APP: new AppChannelAdapter(),
    EMAIL: new EmailChannelAdapter(),
    SMS: new SmsChannelAdapter(),
  };

  constructor(@Inject(NOTIF_PG_POOL) private readonly pool: Pool) {}

  private async withNotifClient<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE system_worker');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  @OnEvent('*')
  handle(envelope: EventEnvelope): void {
    const priority = EVENT_PRIORITY[envelope.event_type];
    if (!priority) return;
    // Defer to the event-loop check phase so pending HTTP I/O callbacks
    // get priority over notification dispatch during write-storm bursts.
    setImmediate(() => {
      this.dispatch(envelope, priority).catch((err: Error) =>
        this.logger.warn(`Notification dispatch failed [${envelope.event_type}]: ${err.message}`),
      );
    });
  }

  private async dispatch(envelope: EventEnvelope, priority: Priority): Promise<void> {
    await this.withNotifClient(async (client) => {
      const recipient = await this.resolveRecipient(client, envelope);
      if (!recipient) return;

      const { title, message } = renderTemplate(envelope);

      for (const channel of channelsFor(priority)) {
        const { rows } = await client.query(
          `INSERT INTO notifications (company_id, user_id, title, message, type, priority, channel, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'PENDING') RETURNING id`,
          [envelope.company_id, recipient.userId, title, message, envelope.event_type, priority, channel],
        );

        const payload: NotificationPayload = { userId: recipient.userId, email: recipient.email, phone: recipient.phone, title, message };
        const delivered = await this.adapters[channel].send(payload);
        await client.query(
          `UPDATE notifications SET status=$2, sent_at=now() WHERE id=$1`,
          [rows[0].id, delivered ? 'SENT' : 'FAILED'],
        );
      }
    });
  }

  private async resolveRecipient(
    client: import('pg').PoolClient,
    envelope: EventEnvelope,
  ): Promise<{ userId: string; email?: string; phone?: string } | null> {
    const { resident_id, prospect_id } = envelope.context;

    if (resident_id) {
      const { rows } = await client.query(
        `SELECT u.id, u.email, u.phone FROM users u JOIN residents r ON r.user_id = u.id WHERE r.id = $1`,
        [resident_id],
      );
      if (rows[0]) return { userId: rows[0].id as string, email: rows[0].email ?? undefined, phone: rows[0].phone ?? undefined };
    }

    if (prospect_id) {
      const { rows } = await client.query(
        `SELECT u.id, u.email, u.phone FROM users u JOIN prospects p ON p.user_id = u.id WHERE p.id = $1`,
        [prospect_id],
      );
      if (rows[0]) return { userId: rows[0].id as string, email: rows[0].email ?? undefined, phone: rows[0].phone ?? undefined };
    }

    if (envelope.actor.user_id && envelope.actor.role !== 'SYSTEM') {
      const { rows } = await client.query(`SELECT id, email, phone FROM users WHERE id=$1`, [envelope.actor.user_id]);
      return rows[0] ? { userId: rows[0].id as string, email: rows[0].email ?? undefined, phone: rows[0].phone ?? undefined } : null;
    }

    const { rows } = await client.query(
      `SELECT id, email, phone FROM users WHERE company_id=$1 AND role='ADMIN' ORDER BY created_at LIMIT 1`,
      [envelope.company_id],
    );
    return rows[0] ? { userId: rows[0].id as string, email: rows[0].email ?? undefined, phone: rows[0].phone ?? undefined } : null;
  }
}
