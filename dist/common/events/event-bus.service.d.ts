import { EventEmitter2 } from '@nestjs/event-emitter';
import { DomainEvent, EventEnvelope } from './domain-events';
import { AuditService } from '../../modules/audit/audit.service';
/**
 * Every domain event passes through here. AuditService subscribes to '*'
 * so audit_logs is the single, guaranteed-complete subscriber (per Event Model).
 * Other modules subscribe via @OnEvent(DomainEvent.X) on their listener classes.
 */
export declare class DomainEventBus {
    private readonly emitter;
    private readonly audit;
    private readonly logger;
    constructor(emitter: EventEmitter2, audit: AuditService);
    publish<P extends Record<string, unknown>>(type: DomainEvent, companyId: string, actor: EventEnvelope['actor'], context: EventEnvelope['context'], payload: P, correlationId?: string): Promise<void>;
}
