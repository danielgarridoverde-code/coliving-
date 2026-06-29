import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AmenitiesService } from './amenities.service';
import { Roles } from '../../common/auth/roles.decorator';
import { CreateAmenityDto } from './dto/create-amenity.dto';
import { UpdateAmenityDto } from './dto/update-amenity.dto';
import { CreateDayBookingDto } from './dto/create-day-booking.dto';
import { SetRestrictionDto } from './dto/set-restriction.dto';

@Controller('api/v1/amenities')
export class AmenitiesController {
  constructor(private readonly amenities: AmenitiesService) {}

  @Get()
  @Roles('ADMIN', 'RESIDENT')
  list(@Query('property_id') propertyId?: string) {
    return this.amenities.listAmenities(propertyId);
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreateAmenityDto) {
    return this.amenities.createAmenity(dto);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() dto: UpdateAmenityDto) {
    return this.amenities.updateAmenity(id, dto);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.amenities.deleteAmenity(id);
  }

  @Get(':id/bookings')
  @Roles('ADMIN', 'RESIDENT')
  listBookings(
    @Param('id') id: string,
    @Query('date') date?: string,
    @Query('month') month?: string,
  ) {
    return this.amenities.listBookings(id, date, month);
  }

  @Post(':id/bookings')
  @Roles('ADMIN', 'RESIDENT')
  createBooking(@Param('id') id: string, @Body() dto: CreateDayBookingDto) {
    return this.amenities.createDayBooking(id, dto);
  }

  @Patch(':id/bookings/:bookingId')
  @Roles('ADMIN')
  updateBooking(
    @Param('id') id: string,
    @Param('bookingId') bookingId: string,
    @Body('status') status: string,
  ) {
    return this.amenities.updateBookingStatus(id, bookingId, status);
  }

  @Delete(':id/bookings/:bookingId')
  @Roles('ADMIN', 'RESIDENT')
  cancelBooking(@Param('id') id: string, @Param('bookingId') bookingId: string) {
    return this.amenities.cancelBooking(id, bookingId);
  }

  @Get(':id/restrictions')
  @Roles('ADMIN')
  listRestrictions(@Param('id') id: string) {
    return this.amenities.listRestrictions(id);
  }

  @Post(':id/restrictions')
  @Roles('ADMIN')
  setRestriction(@Param('id') id: string, @Body() dto: SetRestrictionDto) {
    return this.amenities.setRestriction(id, dto);
  }

  @Delete(':id/restrictions/:restrictionId')
  @Roles('ADMIN')
  removeRestriction(@Param('id') id: string, @Param('restrictionId') restrictionId: string) {
    return this.amenities.removeRestriction(id, restrictionId);
  }
}
