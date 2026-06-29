import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationDispatcherListener } from './listeners/notification-dispatcher.listener';

@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationDispatcherListener],
  exports: [NotificationsService],
})
export class NotificationsModule {}
