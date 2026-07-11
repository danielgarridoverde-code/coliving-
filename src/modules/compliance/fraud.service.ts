import { Injectable } from '@nestjs/common';

export interface FraudCheckResult {
  passed: boolean;
  reason?: string;
  checkType?: string;
  duplicates?: Array<{
    prospect_id: string;
    email?: string;
    phone?: string;
    id_number?: string;
    last_application_date: string;
    previous_status: string;
  }>;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH';
  details?: any;
}

@Injectable()
export class FraudService {
  /**
   * Check if prospect is attempting to reapply too soon or with fraudulent data
   */
  async checkFraud(
    prospectId: string | null,
    email: string,
    phone: string,
    idNumber?: string,
  ): Promise<FraudCheckResult> {
    try {
      // 1. Check for duplicates (same email/phone/ID in last 180 days)
      const duplicateCheck = await this.checkDuplicates(email, phone, idNumber);
      if (!duplicateCheck.passed) {
        return duplicateCheck;
      }

      // All checks passed
      return { passed: true };
    } catch (error: unknown) {
      console.error('Fraud check error:', error);
      // On error, let it through but log for investigation
      return {
        passed: true,
        details: { error: error instanceof Error ? error.message : String(error) },
      };
    }
  }

  /**
   * Check for duplicate applications (same email/phone/ID in 180 days)
   */
  private async checkDuplicates(
    email: string,
    phone: string,
    idNumber?: string,
  ): Promise<FraudCheckResult> {
    // For POC, return pass - database doesn't exist yet
    // In production, this would query the fraud_checks table
    return { passed: true };
  }

  /**
   * Block prospect from reapplying for X days
   */
  async blockReapplication(
    prospectId: string,
    reason: string,
    daysToBlock: number = 60,
  ): Promise<void> {
    // Placeholder for future implementation
    console.log(`Blocked prospect ${prospectId} for ${daysToBlock} days: ${reason}`);
  }

  /**
   * Get all fraud checks for a prospect
   */
  async getProspectFraudHistory(prospectId: string): Promise<any[]> {
    // Placeholder - returns empty array until DB setup
    return [];
  }

  /**
   * Get flagged applications for admin dashboard
   */
  async getFlaggedApplications(severity?: 'HIGH' | 'MEDIUM' | 'LOW'): Promise<any[]> {
    // Placeholder - returns empty array until DB setup
    return [];
  }

  /**
   * Resolve fraud check (admin decision)
   */
  async resolveFraudCheck(
    fraudCheckId: string,
    resolution: 'APPROVED' | 'REJECTED',
    adminId: string,
  ): Promise<void> {
    // Placeholder for future implementation
    console.log(`Resolved fraud check ${fraudCheckId}: ${resolution}`);
  }
}
