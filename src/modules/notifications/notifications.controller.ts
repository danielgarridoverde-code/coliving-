import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../common/auth/roles.decorator';
import { NotificationsService } from './notifications.service';

// No @Roles() by design: both list/markRead endpoints are scoped to
// `user_id=tenant.userId` in the service, so every authenticated role
// only ever sees its own notifications.
@Controller('api/v1/notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@Query('status') status?: string) {
    return this.notifications.list(status);
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string) {
    return this.notifications.markRead(id);
  }

  @Roles('ADMIN')
  @Post('send')
  send(@Body() dto: { user_id: string; title: string; message?: string; priority?: string }) {
    return this.notifications.sendToUser(dto);
  }

  @Roles('ADMIN')
  @Post('broadcast')
  broadcast(@Body() dto: { title: string; message?: string; priority?: string; property_id?: string }) {
    return this.notifications.broadcast(dto);
  }
}
