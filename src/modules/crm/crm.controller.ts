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

  /** Hard-delete all test prospects (FRAUD_TEST_WHITELIST email/phone). Irreversible. */
  @Delete('prospects/test-data/purge')
  purgeTestData() {
    return this.crm.purgeTestProspects();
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
    // Slots are saved individually, but notifications fire ONCE via
    // POST /visit-slots/notify-availability after the admin saves the batch —
    // so the offer email lists all the new times, not just the first.
    return this.crm.createSlot(dto);
  }

  /** Fire ONE round of availability offers after slots are saved (batch). */
  @Post('visit-slots/notify-availability')
  async notifyAvailability() {
    const [newSlots, waitlist] = await Promise.all([
      this.crm.notifyQualifiedOfNewSlots(), // NEW qualified (case A2)
      this.crm.recontactWaitlist(),          // WAITLIST qualified (case B)
    ]);
    return { notified: (newSlots.notified ?? 0) + (waitlist.notified ?? 0) };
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

  /** Admin marks a confirmed booking as no-show. 1st → rebook email · 2nd → WAITLIST */
  @Patch('visit-bookings/:id/no-show')
  markNoShow(@Param('id') id: string) {
    return this.crm.markNoShow(id);
  }

  /** Admin cancels the confirmed visit on a slot → frees slot + emails rebook options */
  @Patch('visit-slots/:slotId/cancel-booking')
  cancelBooking(@Param('slotId') slotId: string) {
    return this.crm.adminCancelBooking(slotId);
  }

  /** Room freed → recontact top-scored qualified WAITLIST prospects with slots */
  @Post('waitlist/recontact')
  recontactWaitlist(@Body('limit') limit?: number) {
    return this.crm.recontactWaitlist(limit ?? 10);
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
