import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ComplianceService } from './compliance.service';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1')
export class ComplianceController {
  constructor(private readonly compliance: ComplianceService) {}

  // ─── Penalties ─────────────────────────────────────────────────────────────

  @Roles('ADMIN')
  @Post('penalties')
  createPenalty(@Body() dto: { contract_id: string; resident_id: string; type: string; amount: number; reason: string; evidence_file_id: string }) {
    return this.compliance.createPenalty(dto);
  }

  @Roles('ADMIN')
  @Patch('penalties/:id/status')
  setPenaltyStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.compliance.setPenaltyStatus(id, status);
  }

  // ─── Warnings ──────────────────────────────────────────────────────────────

  @Roles('ADMIN', 'OWNER')
  @Post('warnings')
  createWarning(@Body() dto: { resident_id: string; rule_id?: string; description: string }) {
    return this.compliance.createWarning(dto.resident_id, dto.rule_id, dto.description);
  }

  @Get('residents/:id/warnings')
  listResidentWarnings(@Param('id') id: string) {
    return this.compliance.listWarnings(id);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('warnings')
  listAllWarnings(
    @Query('resident_id') residentId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.compliance.listWarnings(residentId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  // ─── Strikes ───────────────────────────────────────────────────────────────

  @Roles('ADMIN', 'OWNER')
  @Post('strikes')
  createStrike(@Body() dto: { resident_id: string; contract_id?: string; reason: string; rule_id?: string }) {
    return this.compliance.createStrike(dto);
  }

  @Roles('ADMIN', 'OWNER')
  @Get('strikes')
  listAllStrikes(
    @Query('resident_id') residentId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.compliance.listStrikes(residentId, limit ? Number(limit) : 50, offset ? Number(offset) : 0);
  }

  @Get('residents/:id/strikes')
  listResidentStrikes(@Param('id') id: string) {
    return this.compliance.listStrikes(id);
  }

  @Get('residents/:id/strike-count')
  strikeCount(@Param('id') id: string) {
    return this.compliance.strikeCountForResident(id);
  }

  // ─── Rules ─────────────────────────────────────────────────────────────────

  @Roles('ADMIN', 'OWNER', 'RESIDENT')
  @Get('rules')
  listRules() {
    return this.compliance.listRules();
  }

  @Roles('ADMIN', 'OWNER')
  @Post('rules')
  createRule(@Body() dto: { type: string; description: string }) {
    return this.compliance.createRule(dto);
  }
}
