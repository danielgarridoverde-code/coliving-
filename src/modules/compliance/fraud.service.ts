import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';

export interface FraudCheckResult {
  passed: boolean;
  reason?: string;
  checkType?: string;
  duplicates?: Array<{
    prospect_id: string;
    email?: string;
    phone?: string;
    last_application_date: string;
    previous_status: string;
    matching_fields?: string[];
  }>;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH';
  details?: any;
}

@Injectable()
export class FraudService {
  constructor(
    private db: DatabaseService,
    private tenant: TenantContext,
  ) {}

  /** Normalize a phone to digits only for comparison (+1 615-983-1991 → 16159831991). */
  private static digits(v: string): string {
    return (v ?? '').replace(/\D/g, '');
  }

  /** True when the email or phone is in the FRAUD_TEST_WHITELIST env allowlist. */
  static isWhitelisted(email: string, phone: string): boolean {
    const raw = process.env.FRAUD_TEST_WHITELIST;
    if (!raw) return false;
    const entries = raw.split(',').map(s => s.trim()).filter(Boolean);
    const emailLc = (email ?? '').trim().toLowerCase();
    const phoneDigits = FraudService.digits(phone);
    for (const e of entries) {
      if (e.includes('@')) {
        if (e.toLowerCase() === emailLc) return true;
      } else {
        const d = FraudService.digits(e);
        if (d && phoneDigits && (d === phoneDigits || phoneDigits.endsWith(d) || d.endsWith(phoneDigits))) return true;
      }
    }
    return false;
  }

  /**
   * Check if prospect is attempting to reapply too soon or with fraudulent data
   */
  async checkFraud(
    prospectId: string | null,
    email: string,
    phone: string,
    idNumber?: string,
    companyId?: string,
  ): Promise<FraudCheckResult> {
    try {
      // 0. Test whitelist — designated test email/phone always bypass fraud
      // so the team can exercise the full apply flow. Configured via the
      // FRAUD_TEST_WHITELIST env var (comma-separated emails and/or phones).
      if (FraudService.isWhitelisted(email, phone)) {
        return { passed: true };
      }

      // 1. Check for duplicates (same email/phone in last 180 days)
      const duplicateCheck = await this.checkDuplicates(email, phone, companyId);
      if (!duplicateCheck.passed) {
        // Log fraud check (fire-and-forget). Pass companyId so the public
        // /apply endpoint (no tenant context) still logs correctly.
        this.logFraudCheck(prospectId, duplicateCheck.checkType || 'DUPLICATE', 'FAIL', duplicateCheck.severity || 'HIGH', duplicateCheck.details, companyId).catch(() => {});
        return duplicateCheck;
      }

      // All checks passed
      return { passed: true };
    } catch (error: unknown) {
      console.error('Fraud check error:', error);
      return {
        passed: true,
        details: { error: error instanceof Error ? error.message : String(error) },
      };
    }
  }

  /**
   * Check for duplicate applications (same email/phone in 180 days)
   */
  private async checkDuplicates(
    email: string,
    phone: string,
    companyId?: string,
  ): Promise<FraudCheckResult> {
    // Use provided companyId or fall back to TenantContext
    const actualCompanyId = companyId ?? this.tenant.companyId;

    // Use withSystemClient if companyId is provided (public endpoint)
    // Otherwise use withTenantReadClient (authenticated endpoint)
    if (companyId) {
      return this.db.withSystemClient(async (client: any) => {
        return this.runDuplicateQuery(client, email, phone, actualCompanyId);
      });
    } else {
      return this.db.withTenantReadClient(async (client: any) => {
        return this.runDuplicateQuery(client, email, phone, actualCompanyId);
      });
    }
  }

  /**
   * Execute the duplicate detection query
   */
  private async runDuplicateQuery(
    client: any,
    email: string,
    phone: string,
    companyId: string,
  ): Promise<FraudCheckResult> {
    const { rows } = await client.query(
      `SELECT DISTINCT
              p.id as prospect_id,
              p.email,
              p.phone,
              MAX(p.created_at) as last_application_date,
              MAX(p.status) as last_status,
              ARRAY_AGG(DISTINCT CASE
                WHEN p.email = $1 THEN 'EMAIL'
                WHEN p.phone = $2 THEN 'PHONE'
              END) as matching_fields
       FROM prospects p
       WHERE p.company_id = $3
         AND (p.email = $1 OR p.phone = $2)
         AND p.created_at >= NOW() - INTERVAL '180 days'
       GROUP BY p.id, p.email, p.phone`,
      [email, phone, companyId],
    );

      if (rows.length === 0) {
        return { passed: true };
      }

      // Found duplicates
      const duplicates = rows.map((r: any) => ({
        prospect_id: r.prospect_id,
        email: r.email,
        phone: r.phone,
        last_application_date: r.last_application_date,
        previous_status: r.last_status,
        matching_fields: r.matching_fields?.filter((f: string | null) => f),
      }));

      // Determine severity
      const emailMatch = duplicates.some((d: any) => d.matching_fields?.includes('EMAIL'));
      const phoneMatch = duplicates.some((d: any) => d.matching_fields?.includes('PHONE'));

      let severity: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
      let checkType = 'DUPLICATE_EMAIL';

      if (emailMatch && phoneMatch) {
        severity = 'HIGH';
        checkType = 'DUPLICATE_EMAIL_PHONE';
      } else if (emailMatch) {
        severity = 'MEDIUM';
        checkType = 'DUPLICATE_EMAIL';
      } else if (phoneMatch) {
        severity = 'MEDIUM';
        checkType = 'DUPLICATE_PHONE';
      }

    return {
      passed: false,
      reason: checkType,
      checkType,
      severity,
      duplicates,
      details: {
        matching_fields: duplicates[0].matching_fields,
        days_since_previous: Math.floor(
          (Date.now() - new Date(duplicates[0].last_application_date).getTime()) / (1000 * 60 * 60 * 24)
        ),
      },
    };
  }

  /**
   * Block prospect from reapplying for X days
   */
  async blockReapplication(
    prospectId: string,
    reason: string,
    daysToBlock: number = 60,
  ): Promise<void> {
    return this.db.withTenantClient(async (client: any) => {
      await client.query(
        `INSERT INTO reapplication_blocks (company_id, prospect_id, reason, blocked_until, can_reapply_after_days)
         VALUES ($1, $2, $3, NOW() + INTERVAL '1 day' * $4, $4)
         ON CONFLICT (prospect_id, company_id) DO UPDATE SET
           blocked_until = NOW() + INTERVAL '1 day' * $4,
           reason = $3`,
        [this.tenant.companyId, prospectId, reason, daysToBlock],
      );
    });
  }

  /**
   * Get all fraud checks for a prospect
   */
  async getProspectFraudHistory(prospectId: string): Promise<any[]> {
    return this.db.withTenantReadClient(async (client: any) => {
      const { rows } = await client.query(
        `SELECT id, check_type, result, severity, details, checked_at, resolution
         FROM fraud_checks
         WHERE prospect_id = $1 AND company_id = $2
         ORDER BY checked_at DESC
         LIMIT 20`,
        [prospectId, this.tenant.companyId],
      );
      return rows;
    });
  }

  /**
   * Get flagged applications for admin dashboard
   */
  async getFlaggedApplications(severity?: 'HIGH' | 'MEDIUM' | 'LOW'): Promise<any[]> {
    return this.db.withTenantReadClient(async (client: any) => {
      let query = `
        SELECT DISTINCT
          p.id as prospect_id,
          p.email,
          p.phone,
          p.first_name,
          p.last_name,
          p.score,
          MAX(fc.checked_at) as last_fraud_check,
          MAX(fc.severity) as max_severity,
          ARRAY_AGG(DISTINCT fc.check_type) as check_types,
          COUNT(DISTINCT fc.id) as fraud_check_count
        FROM prospects p
        LEFT JOIN fraud_checks fc ON fc.prospect_id = p.id AND fc.company_id = $1
        WHERE p.company_id = $1
          AND (fc.result IN ('FAIL', 'MANUAL_REVIEW') OR fc.id IS NOT NULL)
        GROUP BY p.id
      `;

      const params: any[] = [this.tenant.companyId];

      if (severity) {
        query += ` HAVING MAX(fc.severity) = $2`;
        params.push(severity);
      }

      query += ` ORDER BY MAX(fc.checked_at) DESC LIMIT 100`;

      const { rows } = await client.query(query, params);
      return rows;
    });
  }

  /**
   * Resolve fraud check (admin decision)
   */
  async resolveFraudCheck(
    fraudCheckId: string,
    resolution: 'APPROVED' | 'REJECTED',
    adminId: string,
  ): Promise<void> {
    return this.db.withTenantClient(async (client: any) => {
      await client.query(
        `UPDATE fraud_checks
         SET resolution = $1, flagged_by = $2, resolved_at = NOW()
         WHERE id = $3 AND company_id = $4`,
        [resolution, adminId, fraudCheckId, this.tenant.companyId],
      );
    });
  }

  /**
   * Log fraud check result (internal, fire-and-forget)
   */
  private async logFraudCheck(
    prospectId: string | null,
    checkType: string,
    result: 'PASS' | 'FAIL' | 'MANUAL_REVIEW',
    severity: 'LOW' | 'MEDIUM' | 'HIGH',
    details: any,
    companyId?: string,
  ): Promise<void> {
    // On the public /apply endpoint there is no tenant context, so companyId
    // must be passed in and we must use the system client (BYPASSRLS).
    const actualCompanyId = companyId ?? this.tenant.companyId;
    if (!actualCompanyId) {
      console.error('Failed to log fraud check: no company_id available');
      return;
    }
    const insert = (client: any) =>
      client.query(
        `INSERT INTO fraud_checks (
          company_id, prospect_id, check_type, result, severity, details, checked_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [actualCompanyId, prospectId, checkType, result, severity, JSON.stringify(details)],
      );
    try {
      if (companyId) {
        await this.db.withSystemClient(insert);
      } else {
        await this.db.withTenantClient(insert);
      }
    } catch (error) {
      console.error('Failed to log fraud check:', error);
      // Don't throw - logging errors shouldn't break the main flow
    }
  }
}
