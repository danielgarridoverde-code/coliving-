import { Global, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { DomainEventBus } from './event-bus.service';
import { AuditModule } from '../../modules/audit/audit.module';

@Global()
@Module({
  imports: [EventEmitterModule.forRoot({ wildcard: true }), AuditModule],
  providers: [DomainEventBus],
  exports: [DomainEventBus],
})
export class EventsModule {}
