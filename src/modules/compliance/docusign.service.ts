import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

export interface SigningEnvelope {
  id: string;
  contract_id: string;
  resident_email: string;
  admin_email: string;
  created_at: string;
  expires_at: string;
  resident_signed_at?: string;
  admin_signed_at?: string;
  status: 'PENDING' | 'RESIDENT_SIGNED' | 'COMPLETED' | 'EXPIRED' | 'DECLINED';
  signed_pdf_url?: string;
  document_hash?: string;
}

@Injectable()
export class DocuSignService {
  private docusignApiKey = process.env.DOCUSIGN_API_KEY;
  private docusignAccountId = process.env.DOCUSIGN_ACCOUNT_ID;
  private docusignEndpoint = process.env.DOCUSIGN_ENDPOINT || 'https://demo.docusign.net/restapi';

  constructor(
    private db: DatabaseService,
    private tenant: TenantContext,
  ) {}

  /**
   * Create signing envelope and send for signature (7-day expiry)
   * TODO: Integrate with DocuSign API when credentials are available
   */
  async createSigningEnvelope(
    contractId: string,
    contractPdfBase64: string,
    residentEmail: string,
    residentName: string,
    adminEmail: string,
  ): Promise<SigningEnvelope> {
    // TODO: Call DocuSign API to create envelope
    // For now, return mock envelope ready for DB storage
    const envelopeId = `ENV-${Date.now()}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Save envelope to DB
    return this.db.withTenantClient(async (client: any) => {
      await client.query(
        `INSERT INTO signing_envelopes (
          id, contract_id, resident_email, admin_email,
          created_at, expires_at, status
        ) VALUES ($1, $2, $3, $4, NOW(), $5, 'PENDING')`,
        [envelopeId, contractId, residentEmail, adminEmail, expiresAt],
      );

      return {
        id: envelopeId,
        contract_id: contractId,
        resident_email: residentEmail,
        admin_email: adminEmail,
        created_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
        status: 'PENDING' as const,
      };
    });
  }

  /**
   * Handle DocuSign webhook when envelope is signed
   * TODO: Verify webhook signature from DocuSign
   */
  async handleSigningWebhook(event: any): Promise<void> {
    if (event.status !== 'completed') {
      return; // Only process completed envelopes
    }

    const envelopeId = event.envelopeId;

    // TODO: Fetch signed PDF from DocuSign API
    // TODO: Calculate document hash (SHA256)
    // TODO: Update contract status to ACTIVE
    // TODO: Grant portal access to resident
    // TODO: Log to audit trail

    return this.db.withTenantClient(async (client: any) => {
      // Mark envelope as completed
      await client.query(
        `UPDATE signing_envelopes
         SET status = 'COMPLETED',
             resident_signed_at = $2,
             admin_signed_at = $3
         WHERE id = $1`,
        [
          envelopeId,
          event.signerTimestamp || new Date(),
          event.adminTimestamp || new Date(),
        ],
      );
    });
  }

  /**
   * Get signing envelope by ID
   */
  async getEnvelope(envelopeId: string): Promise<SigningEnvelope | null> {
    return this.db.withTenantReadClient(async (client: any) => {
      const { rows } = await client.query(
        `SELECT * FROM signing_envelopes WHERE id = $1 AND company_id = $2`,
        [envelopeId, this.tenant.companyId],
      );
      return rows[0] || null;
    });
  }

  /**
   * Get all pending envelopes for a contract
   */
  async getPendingEnvelopes(contractId: string): Promise<SigningEnvelope[]> {
    return this.db.withTenantReadClient(async (client: any) => {
      const { rows } = await client.query(
        `SELECT * FROM signing_envelopes
         WHERE contract_id = $1 AND company_id = $2 AND status IN ('PENDING', 'RESIDENT_SIGNED')
         ORDER BY created_at DESC`,
        [contractId, this.tenant.companyId],
      );
      return rows;
    });
  }

  /**
   * Check if envelope has expired (past 7-day window)
   */
  async handleExpiredEnvelopes(): Promise<number> {
    return this.db.withTenantClient(async (client: any) => {
      const { rowCount } = await client.query(
        `UPDATE signing_envelopes
         SET status = 'EXPIRED'
         WHERE company_id = $1 AND status = 'PENDING' AND expires_at < NOW()`,
        [this.tenant.companyId],
      );
      return rowCount || 0;
    });
  }
}
