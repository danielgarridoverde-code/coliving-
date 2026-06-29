import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { VisitsService } from './visits.service';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class VisitsController {
  constructor(private readonly visits: VisitsService) {}

  @Roles('ADMIN')
  @Get('visits')
  listAll(@Query('date') date?: string, @Query('status') status?: string) {
    return this.visits.listAll(date, status);
  }

  @Roles('ADMIN', 'RESIDENT')
  @Post('residents/:id/visits')
  register(@Param('id') id: string, @Body() dto: { visitor_name: string; phone?: string; vehicle?: string; plate?: string; scheduled_at: string }) {
    return this.visits.register(id, dto);
  }

  @Roles('ADMIN', 'RESIDENT')
  @Get('residents/:id/visits')
  list(@Param('id') id: string) {
    return this.visits.listForResident(id);
  }

  /** Front-desk arrival/departure logging — admin-facing. */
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
