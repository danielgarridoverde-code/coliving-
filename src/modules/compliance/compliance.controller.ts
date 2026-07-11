import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { FraudService } from './fraud.service';
import { DocuSignService } from './docusign.service';

@Controller('compliance')
export class ComplianceController {
  constructor(
    private fraud: FraudService,
    private docusign: DocuSignService,
  ) {}

  /**
   * GET /compliance/flagged-applications
   * Admin endpoint: Get all flagged applications
   */
  @Get('flagged-applications')
  async getFlaggedApplications() {
    return this.fraud.getFlaggedApplications();
  }

  /**
   * GET /compliance/flagged-applications/severity/:severity
   * Admin endpoint: Filter by severity (HIGH, MEDIUM, LOW)
   */
  @Get('flagged-applications/severity/:severity')
  async getFlaggedBySerity(
    @Param('severity') severity: 'HIGH' | 'MEDIUM' | 'LOW',
  ) {
    return this.fraud.getFlaggedApplications(severity);
  }

  /**
   * GET /compliance/prospect/:prospectId/fraud-history
   * Admin endpoint: Get fraud check history for a prospect
   */
  @Get('prospect/:prospectId/fraud-history')
  async getProspectFraudHistory(
    @Param('prospectId') prospectId: string,
  ) {
    return this.fraud.getProspectFraudHistory(prospectId);
  }

  /**
   * POST /compliance/fraud-check/:fraudCheckId/resolve
   * Admin endpoint: Resolve fraud check (approve or reject)
   */
  @Post('fraud-check/:fraudCheckId/resolve')
  async resolveFraudCheck(
    @Param('fraudCheckId') fraudCheckId: string,
    @Body() { resolution }: { resolution: 'APPROVED' | 'REJECTED' },
  ) {
    // TODO: Get adminId from JWT context
    return this.fraud.resolveFraudCheck(fraudCheckId, resolution, 'admin-id');
  }

  /**
   * POST /compliance/block-reapplication/:prospectId
   * Admin endpoint: Block prospect from reapplying for X days
   */
  @Post('block-reapplication/:prospectId')
  async blockReapplication(
    @Param('prospectId') prospectId: string,
    @Body() { reason, daysToBlock }: { reason: string; daysToBlock?: number },
  ) {
    return this.fraud.blockReapplication(prospectId, reason, daysToBlock);
  }

  /**
   * POST /compliance/webhooks/docusign
   * DocuSign webhook: Handle signature completion events
   * TODO: Verify DocuSign X-Signature header before processing
   */
  @Post('webhooks/docusign')
  async handleDocuSignWebhook(
    @Body() event: any,
  ) {
    // Fire-and-forget webhook processing
    // TODO: Verify webhook signature + connect to contracts table
    this.docusign.handleSigningWebhook(event).catch(() => {});
    return { received: true };
  }
}
