import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CrmService } from './crm.service';
import { CreateProspectDto } from './dto/create-prospect.dto';
import { ScheduleVisitDto, CompleteVisitDto } from './dto/schedule-visit.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Roles('ADMIN')
@Controller('api/v1')
export class CrmController {
  constructor(private readonly crm: CrmService) {}

  // ── Prospects ───────────────────────────────────────────────────────

  @Post('prospects')
  create(@Body() dto: CreateProspectDto) {
    return this.crm.createProspect(dto);
  }

  @Get('prospects')
  list(@Query('status') status?: string, @Query('deleted') deleted?: string) {
    return this.crm.listProspects(status, deleted === 'true');
  }

  @Delete('prospects/:id')
  deleteProspect(@Param('id') id: string) {
    return this.crm.deleteProspect(id);
  }

  @Patch('prospects/:id/restore')
  restoreProspect(@Param('id') id: string) {
    return this.crm.restoreProspect(id);
  }

  @Get('prospects/summary')
  summary() {
    return this.crm.getCrmSummary();
  }

  @Get('prospects/:id')
  findOne(@Param('id') id: string) {
    return this.crm.findProspect(id);
  }

  @Patch('prospects/:id/status')
  setStatus(
    @Param('id') id: string,
    @Body('status') status: string,
    @Body('reason') reason?: string,
  ) {
    return this.crm.setProspectStatus(id, status, reason);
  }

  // ── Visits ──────────────────────────────────────────────────────────

  @Post('prospects/:id/visits')
  scheduleVisit(@Param('id') id: string, @Body() dto: ScheduleVisitDto) {
    return this.crm.scheduleVisit(id, dto);
  }

  @Patch('visits/:id/complete')
  completeVisit(@Param('id') id: string, @Body() dto: CompleteVisitDto) {
    return this.crm.completeVisit(id, dto);
  }

  // ── Visit Slots (admin manages availability) ─────────────────────────

  @Get('visit-slots')
  listSlots(@Query('room_id') roomId?: string, @Query('from') from?: string) {
    return this.crm.listSlots(roomId, from);
  }

  @Post('visit-slots')
  createSlot(@Body() dto: { room_id?: string; slot_datetime: string; duration_min?: number; notes?: string }) {
    return this.crm.createSlot(dto);
  }

  @Delete('visit-slots/available/all')
  clearAvailableSlots() {
    return this.crm.clearAvailableSlots();
  }

  @Delete('visit-slots/:id')
  deleteSlot(@Param('id') id: string) {
    return this.crm.deleteSlot(id);
  }

  @Post('visit-slots/:slotId/book/:prospectId')
  bookSlot(@Param('slotId') slotId: string, @Param('prospectId') prospectId: string) {
    return this.crm.bookSlot(slotId, prospectId);
  }

  // ── Referrals / Waitlist ─────────────────────────────────────────────

  @Get('residents/:id/referrals')
  referrals(@Param('id') id: string) {
    return this.crm.listReferrals(id);
  }

  @Get('waitlist')
  waitlist() {
    return this.crm.listWaitlist();
  }
}
