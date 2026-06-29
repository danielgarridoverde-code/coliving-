import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'crypto';
import { DomainEvent, EventEnvelope } from './domain-events';
import { AuditService } from '../../modules/audit/audit.service';

/**
 * Every domain event passes through here. AuditService subscribes to '*'
 * so audit_logs is the single, guaranteed-complete subscriber (per Event Model).
 * Other modules subscribe via @OnEvent(DomainEvent.X) on their listener classes.
 */
@Injectable()
export class DomainEventBus {
  private readonly logger = new Logger(DomainEventBus.name);

  constructor(
    private readonly emitter: EventEmitter2,
    private readonly audit: AuditService,
  ) {}

  async publish<P extends Record<string, unknown>>(
    type: DomainEvent,
    companyId: string,
    actor: EventEnvelope['actor'],
    context: EventEnvelope['context'],
    payload: P,
    correlationId?: string,
  ): Promise<void> {
    const envelope: EventEnvelope<P> = {
      event_id: randomUUID(),
      event_type: type,
      occurred_at: new Date().toISOString(),
      company_id: companyId,
      actor,
      context,
      payload,
      correlation_id: correlationId ?? randomUUID(),
    };

    // Audit write is best-effort: pool contention under concurrent load must not
    // cascade into domain operation failures (B-009). Errors are logged, not thrown.
    this.audit.recordFromEvent(envelope).catch((err: Error) =>
      this.logger.warn(`Audit write skipped under load: ${err.message}`),
    );

    // EventEmitter2 with wildcard:true already delivers this envelope to @OnEvent('*')
    // listeners when emit(type) is called — no second emit needed.
    this.emitter.emit(type, envelope);
  }
}
