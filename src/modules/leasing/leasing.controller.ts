import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Request } from 'express';
import { LeasingService } from './leasing.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('api/v1/contracts')
export class LeasingController {
  constructor(private readonly leasing: LeasingService) {}

  @Roles('ADMIN')
  @Post()
  create(@Body() dto: CreateContractDto) {
    return this.leasing.create(dto);
  }

  @Roles('ADMIN')
  @Get()
  list(
    @Query('status') status?: string,
    @Query('property_id') propertyId?: string,
    @Query('resident_id') residentId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('room_id') roomId?: string,
  ) {
    return this.leasing.list(status, propertyId, residentId, limit ? Number(limit) : 50, offset ? Number(offset) : 0, roomId);
  }

  @Roles('ADMIN')
  @Get('expiring')
  expiring(@Query('days') days?: string) {
    return this.leasing.getExpiringContracts(days ? parseInt(days) : 15);
  }

  @Roles('ADMIN')
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.leasing.findOne(id);
  }

  @Roles('ADMIN')
  @Post(':id/send')
  send(@Param('id') id: string) {
    return this.leasing.send(id);
  }

  @Roles('ADMIN', 'RESIDENT', 'PROSPECT')
  @Post(':id/sign')
  sign(@Param('id') id: string, @Body('signer') signer: string, @Body('consent_given_at') consentGivenAt: string, @Req() req: Request) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ?? req.socket?.remoteAddress ?? 'unknown';
    const userAgent = req.headers['user-agent'] ?? 'unknown';
    return this.leasing.sign(id, signer, ip, userAgent, consentGivenAt);
  }

  @Roles('ADMIN')
  @Post(':id/activate')
  activate(@Param('id') id: string) {
    return this.leasing.activate(id);
  }

  @Roles('ADMIN')
  @Get(':id/renewal-process')
  renewalProcess(@Param('id') id: string) {
    return this.leasing.getRenewalProcess(id);
  }

  @Roles('ADMIN', 'RESIDENT', 'PROSPECT')
  @Post(':id/renew')
  renew(@Param('id') id: string, @Body('response') response: 'RENEW' | 'NOT_RENEW') {
    return this.leasing.respondToRenewal(id, response);
  }

  @Roles('ADMIN')
  @Post(':id/renewal-decision')
  setRenewalDecision(@Param('id') id: string, @Body('decision') decision: 'RENEW' | 'NOT_RENEW') {
    return this.leasing.setAdminRenewalDecision(id, decision);
  }

  @Roles('ADMIN')
  @Patch(':id/cancel')
  cancel(@Param('id') id: string, @Body('reason') reason?: string) {
    return this.leasing.cancelContract(id, reason);
  }

  @Roles('ADMIN')
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: { start_date?: string; end_date?: string; monthly_rent?: number }) {
    return this.leasing.updateContract(id, dto);
  }

  @Roles('ADMIN')
  @Post(':id/checkin')
  checkIn(@Param('id') id: string, @Body() dto: { inventory?: unknown; notes?: string }) {
    return this.leasing.checkIn(id, dto);
  }

  @Roles('ADMIN')
  @Post(':id/checkout')
  checkOut(@Param('id') id: string, @Body() dto: { inventory?: unknown; damages_found?: boolean; settlement?: unknown; notes?: string }) {
    return this.leasing.checkOut(id, dto);
  }
}
