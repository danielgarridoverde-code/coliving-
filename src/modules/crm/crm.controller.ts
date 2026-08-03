import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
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

  /** Approve + attach the move-in offer and pre-selected slots, then email onboarding link. */
  @Post('prospects/:id/approve-offer')
  approveWithOffer(
    @Param('id') id: string,
    @Body() dto: {
      room_id?: string | null; rent?: number | null; payment_day?: number | null;
      deposit?: number | null; deposit_method?: string | null; notes?: string | null;
      move_in_slots?: string[];
    },
  ) {
    return this.crm.approveWithOffer(id, dto);
  }

  /** Full prospect + offer + chosen move-in (used to prefill the resident conversion). */
  @Get('prospects/:id/onboarding')
  onboardingData(@Param('id') id: string) {
    return this.crm.getOnboardingData(id);
  }

  /** Admin confirma que revisó el documento de identidad (candado para poder aprobar). */
  @Post('prospects/:id/verify-identity')
  verifyIdentity(
    @Param('id') id: string,
    @Body() body: { verified?: boolean; notes?: string },
  ) {
    return this.crm.verifyIdentity(id, body.verified ?? true, body.notes);
  }

  /** Admin reviews & approves the generated contract (optional manual edits) → resident can sign. */
  @Post('prospects/:id/approve-contract')
  approveContract(@Param('id') id: string, @Body('contract_html') contractHtml?: string) {
    return this.crm.approveContract(id, contractHtml);
  }

  /** Registro rápido de un residente que YA vive aquí: admin llena info → contrato → email de activación. */
  @Post('residents/quick-onboard')
  quickOnboardResident(
    @Body() body: {
      first_name: string; last_name: string; email: string; phone?: string;
      legal_name?: string; legal_address?: string; id_type?: string; id_number?: string;
      room_id?: string; rent?: number; payment_day?: number; deposit?: number;
      duration_unit?: string; duration_qty?: number; start_date?: string; notes?: string;
    },
  ) {
    return this.crm.quickOnboardResident(body);
  }

  /** Editable contract template (per company). */
  @Get('contract-template')
  getTemplate() {
    return this.crm.getTemplate();
  }

  @Put('contract-template')
  updateTemplate(@Body('body') body: string) {
    return this.crm.updateTemplate(body);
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
