import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { SharedResourcesService } from './shared-resources.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { CreateResourceBookingDto } from './dto/create-resource-booking.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN', 'RESIDENT')
@Controller('api/v1')
export class SharedResourcesController {
  constructor(private readonly sharedResources: SharedResourcesService) {}

  /** Generic reservation endpoint (PARKING, GYM, etc.) */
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

  /** Kitchen / Laundry fairness-engine booking (block_id based, rules enforced server-side) */
  @Post('resource-bookings')
  createBooking(@Body() dto: CreateResourceBookingDto) {
    return this.sharedResources.createBooking(dto);
  }

  /** Full shared calendar — all residents see everyone's bookings for the week. */
  @Get('resource-bookings')
  listBookings(
    @Query('resource_type') resourceType: 'KITCHEN' | 'LAUNDRY',
    @Query('week_start') weekStart?: string,
  ) {
    return this.sharedResources.listResourceBookings(resourceType, weekStart);
  }

  /** Cancel a booking (cascades to extension block automatically). */
  @Delete('resource-bookings/:id')
  cancelBooking(@Param('id') id: string) {
    return this.sharedResources.cancelReservation(id, 'CANCELLED');
  }

  @Get('residents/:id/equity-score')
  equityScore(@Param('id') id: string) {
    return this.sharedResources.getEquityScore(id);
  }
}
