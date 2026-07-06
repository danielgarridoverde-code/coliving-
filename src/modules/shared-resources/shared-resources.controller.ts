import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { SharedResourcesService } from './shared-resources.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { CreateResourceBookingDto } from './dto/create-resource-booking.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN', 'RESIDENT', 'OWNER')
@Controller('api/v1')
export class SharedResourcesController {
  constructor(private readonly sharedResources: SharedResourcesService) {}

  /** Generic reservation (PARKING, GYM, etc.) */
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

  /** Kitchen / Laundry fairness-engine booking */
  @Post('resource-bookings')
  createBooking(@Body() dto: CreateResourceBookingDto) {
    return this.sharedResources.createBooking(dto);
  }

  /** Full shared calendar for a resource type and week */
  @Get('resource-bookings')
  listBookings(
    @Query('resource_type') resourceType: 'KITCHEN' | 'LAUNDRY',
    @Query('week_start') weekStart?: string,
  ) {
    return this.sharedResources.listResourceBookings(resourceType, weekStart);
  }

  @Delete('resource-bookings/:id')
  cancelBooking(@Param('id') id: string) {
    return this.sharedResources.cancelReservation(id, 'CANCELLED');
  }

  @Get('residents/:id/equity-score')
  equityScore(@Param('id') id: string) {
    return this.sharedResources.getEquityScore(id);
  }

  /** Admin: get which resources a resident can access */
  @Roles('ADMIN', 'OWNER')
  @Get('residents/:id/resource-access')
  getResourceAccess(@Param('id') id: string) {
    return this.sharedResources.getResidentResourceAccess(id);
  }

  /** Admin: set which resources a resident can access */
  @Roles('ADMIN', 'OWNER')
  @Patch('residents/:id/resource-access')
  updateResourceAccess(@Param('id') id: string, @Body('allowed_resources') allowedResources: string[]) {
    return this.sharedResources.updateResidentResourceAccess(id, allowedResources);
  }
}
