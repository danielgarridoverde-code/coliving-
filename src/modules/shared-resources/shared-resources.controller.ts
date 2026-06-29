import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { SharedResourcesService } from './shared-resources.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN', 'RESIDENT')
@Controller('api/v1')
export class SharedResourcesController {
  constructor(private readonly sharedResources: SharedResourcesService) {}

  @Post('reservations')
  create(@Body() dto: CreateReservationDto) {
    return this.sharedResources.createReservation(dto);
  }

  @Get('reservations')
  list(@Query('resource_id') resourceId?: string) {
    return this.sharedResources.listReservations(resourceId);
  }

  @Delete('reservations/:id')
  cancel(@Param('id') id: string, @Query('reason') reason?: 'CANCELLED' | 'RELEASED' | 'NO_SHOW') {
    return this.sharedResources.cancelReservation(id, reason);
  }

  @Get('residents/:id/equity-score')
  equityScore(@Param('id') id: string) {
    return this.sharedResources.getEquityScore(id);
  }
}
