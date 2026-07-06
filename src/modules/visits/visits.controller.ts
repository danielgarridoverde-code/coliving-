import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { VisitsService } from './visits.service';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  @Roles('ADMIN')
  @Get('visit-slots/admin')
  listProspectSlots(@Query('property_id') propertyId?: string) {
    return this.visits.listProspectSlots(propertyId);
  }

  @Roles('ADMIN')
  @Get('visits')
  listAll(
    @Query('date') date?: string,
    @Query('status') status?: string,
    @Query('property_id') propertyId?: string,
  ) {
    return this.visits.listAll(date, status, propertyId);
  }

  @Roles('ADMIN', 'RESIDENT')
  @Post('residents/:id/visits')
  register(
    @Param('id') id: string,
    @Body() dto: { visitor_name: string; phone?: string; vehicle?: string; plate?: string; scheduled_at: string },
  ) {
    return this.visits.register(id, dto);
  }

  @Roles('ADMIN', 'RESIDENT')
  @Get('residents/:id/visits')
  list(@Param('id') id: string) {
    return this.visits.listForResident(id);
  }

  @Roles('ADMIN')
  @Patch('visits/:id/approve')
  approve(@Param('id') id: string, @Body() dto: { scheduled_end_at: string }) {
    return this.visits.approve(id, dto);
  }

  @Roles('ADMIN')
  @Patch('visits/:id/reject')
  reject(@Param('id') id: string, @Body() dto: { reason?: string }) {
    return this.visits.reject(id, dto);
  }

  @Roles('ADMIN')
  @Patch('visits/:id/checkin')
  checkIn(@Param('id') id: string) {
    return this.visits.checkIn(id);
  }

  @Roles('ADMIN')
  @Patch('visits/:id/checkout')
  checkOut(@Param('id') id: string) {
    return this.visits.checkOut(id);
  }
}
