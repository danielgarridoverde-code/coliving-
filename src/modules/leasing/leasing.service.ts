import { ForbiddenException, Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { CreateContractDto } from './dto/create-contract.dto';
import { EmailService } from '../../common/email/email.service';
import { DocuSignService } from '../compliance/docusign.service';

@Injectable()
export class LeasingService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly email: EmailService,
    private readonly docusign: DocuSignService,
  ) {}

  async create(dto: CreateContractDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows: seqRows } = await client.query(`SELECT nextval('contract_seq')::text AS n`);
      const contractNumber = `C-${seqRows[0].n}`;
      const { rows } = await client.query(
        `INSERT INTO contracts
           (company_id, contract_number, resident_id, room_id, property_id,
            start_date, end_date, monthly_rent, deposit_amount, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'DRAFT')
         RETURNING *`,
        [
          this.tenant.companyId, contractNumber, dto.resident_id, dto.room_id,
          dto.property_id, dto.start_date, dto.end_date, dto.monthly_rent, dto.deposit_amount,
        ],
      );
      const contract = rows[0];

      await this.bus.publish(
        DomainEvent.CONTRACT_GENERATED,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
        { contract_number: contractNumber, terms: dto },
      );

      return contract;
    });
  }

  async send(contractId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE contracts SET status='SENT' WHERE id=$1 RETURNING *`,
        [contractId],
      );
      const contract = rows[0];

      // Fetch resident email + name + account status for notification
      const { rows: resRows } = await client.query(
        `SELECT u.id AS user_id, u.email, u.first_name, u.last_name, u.status AS user_status
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
          WHERE c.id=$1`,
        [contractId],
      );
      const portalUrl = process.env.FRONTEND_URL ?? 'https://lolocoliving.com';
      const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@lolocoliving.com';

      if (resRows[0]?.email) {
        const res = resRows[0];
        const name = [res.first_name, res.last_name].filter(Boolean).join(' ') || 'Residente';

        // Build the signing URL. If the account hasn't been claimed yet (INACTIVE),
        // generate a one-time claim token so the resident can activate their account
        // and land directly on the contract signing page in one step.
        let signingUrl = `${portalUrl}/portal/contrato`;
        if (res.user_status === 'INACTIVE') {
          const claimToken = randomBytes(32).toString('hex');
          await this.db.withSystemClient(async (sys) => {
            await sys.query(
              `UPDATE account_claim_tokens SET expires_at=now() WHERE user_id=$1 AND claimed_at IS NULL`,
              [res.user_id],
            );
            await sys.query(
              `INSERT INTO account_claim_tokens (user_id, token) VALUES ($1, $2)`,
              [res.user_id, claimToken],
            );
          });
          signingUrl = `${portalUrl}/claim?token=${claimToken}&next=/portal/contrato`;
        }

        this.email.send({
          to: res.email,
          subject: `Tu contrato está listo para firmar — LoLô Co-Living`,
          html: this.email.contractSentHtml({
            name,
            contractNumber: contract.contract_number ?? contractId.slice(0, 8),
            startDate: new Date(contract.start_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
            endDate: new Date(contract.end_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
            rent: `$${Number(contract.monthly_rent).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            portalUrl: signingUrl,
          }),
        }).catch(() => {/* non-blocking */});

        // Create DocuSign envelope for digital signature (7-day expiry)
        this.docusign.createSigningEnvelope(
          contractId,
          '', // contractPdfBase64 TODO: fetch from contract PDF storage
          res.email,
          name,
          adminEmail,
        ).catch(() => {/* non-blocking */});
      }

      await this.bus.publish(
        DomainEvent.CONTRACT_SENT,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        { contract_id: contract.id },
        { sent_at: new Date().toISOString() },
      );
      return contract;
    });
  }

  async sign(contractId: string, signer: string, signerIp = 'unknown', signerUserAgent = 'unknown', consentGivenAt?: string) {
    return this.db.withTenantClient(async (client) => {
      if (this.tenant.role === 'RESIDENT') {
        const { rows: ownerRows } = await client.query(
          `SELECT r.user_id, u.email FROM contracts c JOIN residents r ON r.id = c.resident_id JOIN users u ON u.id = r.user_id WHERE c.id=$1`,
          [contractId],
        );
        if (ownerRows[0]?.user_id !== this.tenant.userId) {
          throw new ForbiddenException("Cannot sign another resident's contract");
        }
      }

      // Get signer email from user record
      const { rows: userRows } = await client.query(
        `SELECT u.email, u.first_name, u.last_name FROM users u WHERE u.id=$1`,
        [this.tenant.userId],
      );
      const signerEmail = userRows[0]?.email ?? signer;
      const firstName = userRows[0]?.first_name ?? '';
      const lastName = userRows[0]?.last_name ?? '';

      const { rows } = await client.query(
        `UPDATE contracts SET status='SIGNED', signed_at=now(),
           signer_email=$2, signer_ip=$3, signer_user_agent=$4,
           consent_given_at=COALESCE($5::timestamptz, now())
         WHERE id=$1 RETURNING *`,
        [contractId, signerEmail, signerIp, signerUserAgent, consentGivenAt ?? null],
      );
      const contract = rows[0];

      await this.bus.publish(
        DomainEvent.CONTRACT_SIGNED,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        { contract_id: contract.id },
        { signed_at: contract.signed_at, signer, signer_email: signerEmail, signer_ip: signerIp },
      );

      // Email confirmation to resident + admin
      const portalUrl = process.env.FRONTEND_URL ?? 'https://lolocoliving.com';
      const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@lolocoliving.com';
      const fullName = [firstName, lastName].filter(Boolean).join(' ') || signer;

      this.email.send({
        to: signerEmail,
        subject: `Contrato ${contract.contract_number ?? ''} firmado — LoLô Co-Living`,
        html: this.email.contractSignedResidentHtml({
          name: fullName,
          contractNumber: contract.contract_number ?? contractId.slice(0, 8),
          startDate: new Date(contract.start_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
          endDate: new Date(contract.end_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
          rent: `$${Number(contract.monthly_rent).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          signedAt: new Date(contract.signed_at).toLocaleString('es-MX', { dateStyle: 'full', timeStyle: 'short' }),
          signerIp,
          portalUrl,
        }),
      }).catch(() => {/* non-blocking */});

      this.email.send({
        to: adminEmail,
        subject: `Contrato ${contract.contract_number ?? ''} firmado por ${fullName}`,
        html: this.email.contractSignedAdminHtml({
          residentName: fullName,
          residentEmail: signerEmail,
          contractNumber: contract.contract_number ?? contractId.slice(0, 8),
          startDate: new Date(contract.start_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
          endDate: new Date(contract.end_date).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
          rent: `$${Number(contract.monthly_rent).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          signedAt: new Date(contract.signed_at).toLocaleString('es-MX', { dateStyle: 'full', timeStyle: 'short' }),
          signerIp,
          signerUserAgent,
          adminUrl: `${portalUrl}/admin/contracts/${contractId}`,
        }),
      }).catch(() => {/* non-blocking */});

      return contract;
    });
  }

  /**
   * RM006-010: activation is the trigger point for the whole operational
   * chain — generates PaymentObligations, sets room OCCUPIED, and starts
   * the renewal pipeline. Each effect is a *subscriber* to ContractActivated,
   * not called directly here (see finance-ops & automation listeners).
   */
  async activate(contractId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE contracts SET status='ACTIVE' WHERE id=$1 RETURNING *`,
        [contractId],
      );
      const contract = rows[0];

      await client.query(`UPDATE rooms SET status='OCCUPIED' WHERE id=$1`, [contract.room_id]);

      await this.bus.publish(
        DomainEvent.CONTRACT_ACTIVATED,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
        {
          start_date: contract.start_date,
          end_date: contract.end_date,
          monthly_rent: contract.monthly_rent,
          deposit_amount: contract.deposit_amount,
        },
      );

      return contract;
    });
  }

  /** List + filter for the Contracts List screen. */
  list(status?: string, propertyId?: string, residentId?: string, limit = 50, offset = 0, roomId?: string) {
    return this.db.withTenantReadClient(async (client) => {
      const conditions: string[] = [];
      const params: any[] = [];
      params.push(this.tenant.companyId); conditions.push(`c.company_id=$${params.length}`);
      if (status) { params.push(status); conditions.push(`c.status=$${params.length}`); }
      if (propertyId) { params.push(propertyId); conditions.push(`c.property_id=$${params.length}`); }
      if (residentId) { params.push(residentId); conditions.push(`c.resident_id=$${params.length}`); }
      if (roomId) { params.push(roomId); conditions.push(`c.room_id=$${params.length}`); }
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const where = `WHERE ${conditions.join(' AND ')}`;

      const { rows } = await client.query(
        `SELECT c.*, u.first_name, u.last_name, rm.name AS room_name, p.name AS property_name,
                COUNT(*) OVER() AS total_count
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
           JOIN rooms rm ON rm.id = c.room_id
           JOIN properties p ON p.id = c.property_id
          ${where}
          ORDER BY c.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...c }) => c), total };
    });
  }

  findOne(contractId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT c.*, u.first_name, u.last_name, u.email, u.phone, rm.name AS room_name, p.name AS property_name
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
           JOIN rooms rm ON rm.id = c.room_id
           JOIN properties p ON p.id = c.property_id
          WHERE c.id=$1`,
        [contractId],
      );
      return rows[0];
    });
  }

  // ---------------------------------------------------------------------
  // Renewal pipeline
  // ---------------------------------------------------------------------

  getRenewalProcess(contractId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM renewal_processes WHERE contract_id=$1 ORDER BY created_at DESC LIMIT 1`,
        [contractId],
      );
      return rows[0];
    });
  }

  /**
   * Resident's renewal decision. RENEW -> RenewalApproved (admin can later
   * issue a new contract via create()+activate(), linked via
   * renewal_processes.new_contract_id). NOT_RENEW -> NonRenewalDeclared,
   * which coliving-crm-vacancy listens to in order to open a FUTURE vacancy.
   */
  async respondToRenewal(contractId: string, response: 'RENEW' | 'NOT_RENEW') {
    return this.db.withTenantClient(async (client) => {
      const { rows: contractRows } = await client.query(
        `SELECT c.*, r.user_id AS resident_user_id FROM contracts c JOIN residents r ON r.id = c.resident_id WHERE c.id=$1`,
        [contractId],
      );
      const contract = contractRows[0];

      if (this.tenant.role === 'RESIDENT' && contract?.resident_user_id !== this.tenant.userId) {
        throw new ForbiddenException("Cannot respond to renewal for another resident's contract");
      }

      const { rows } = await client.query(
        `UPDATE renewal_processes SET resident_response=$2, stage='RESPONDED', updated_at=now()
           WHERE contract_id=$1 AND stage != 'CLOSED'
         RETURNING *`,
        [contractId, response],
      );
      let process = rows[0];
      if (!process) {
        const inserted = await client.query(
          `INSERT INTO renewal_processes (contract_id, stage, resident_response)
           VALUES ($1,'RESPONDED',$2) RETURNING *`,
          [contractId, response],
        );
        process = inserted.rows[0];
      }

      await this.bus.publish(
        DomainEvent.RESIDENT_RENEWAL_RESPONSE_RECEIVED,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
        { response, renewal_process_id: process.id },
      );

      if (response === 'RENEW') {
        await client.query(`UPDATE renewal_processes SET stage='APPROVED', admin_decision='APPROVED' WHERE id=$1`, [process.id]);
        await this.bus.publish(
          DomainEvent.RENEWAL_APPROVED,
          this.tenant.companyId,
          { user_id: this.tenant.userId, role: this.tenant.role },
          { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
          { renewal_process_id: process.id },
        );
      } else {
        await client.query(`UPDATE renewal_processes SET stage='CLOSED', admin_decision='NOT_RENEWED' WHERE id=$1`, [process.id]);
        await this.bus.publish(
          DomainEvent.RENEWAL_REJECTED,
          this.tenant.companyId,
          { user_id: this.tenant.userId, role: this.tenant.role },
          { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
          { renewal_process_id: process.id },
        );
        await this.bus.publish(
          DomainEvent.NON_RENEWAL_DECLARED,
          this.tenant.companyId,
          { user_id: this.tenant.userId, role: this.tenant.role },
          { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
          { effective_date: contract.end_date },
        );
      }

      return process;
    });
  }

  // ---------------------------------------------------------------------
  // Check-in / Check-out
  // ---------------------------------------------------------------------

  async checkIn(contractId: string, dto: { inventory?: unknown; notes?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [contractId]);
      const contract = contractRows[0];

      const { rows } = await client.query(
        `INSERT INTO check_ins (contract_id, room_id, inventory, notes) VALUES ($1,$2,$3,$4) RETURNING *`,
        [contractId, contract.room_id, dto.inventory ?? null, dto.notes ?? null],
      );

      await this.bus.publish(
        DomainEvent.CHECK_IN_COMPLETED,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id },
        { check_in_id: rows[0].id },
      );

      return rows[0];
    });
  }

  /**
   * On checkout: records the inspection, publishes CheckOutCompleted
   * (consumed by coliving-crm-vacancy to open the vacancy). If damages
   * are found, also publishes PenaltyCreated and inserts a `penalties`
   * row for coliving-finance to bill.
   */
  async checkOut(contractId: string, dto: { inventory?: unknown; damages_found?: boolean; settlement?: unknown; notes?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [contractId]);
      const contract = contractRows[0];

      const { rows } = await client.query(
        `INSERT INTO check_outs (contract_id, room_id, inventory, damages_found, settlement, notes)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [contractId, contract.room_id, dto.inventory ?? null, dto.damages_found ?? false, dto.settlement ?? null, dto.notes ?? null],
      );
      const checkOut = rows[0];

      await client.query(`UPDATE contracts SET status='FINISHED' WHERE id=$1`, [contractId]);

      const context = { contract_id: contractId, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id };

      await this.bus.publish(
        DomainEvent.CHECK_OUT_COMPLETED,
        this.tenant.companyId,
        { user_id: this.tenant.userId, role: this.tenant.role },
        context,
        { check_out_id: checkOut.id, damages_found: checkOut.damages_found },
      );

      if (checkOut.damages_found) {
        const { rows: penaltyRows } = await client.query(
          `INSERT INTO penalties (company_id, contract_id, resident_id, type, amount, reason, responsible_user_id, status)
           VALUES ($1,$2,$3,'DAMAGE',0,'Damages found at checkout',$4,'PENDING') RETURNING *`,
          [this.tenant.companyId, contractId, contract.resident_id, this.tenant.userId],
        );
        await this.bus.publish(
          DomainEvent.PENALTY_CREATED,
          this.tenant.companyId,
          { user_id: this.tenant.userId, role: this.tenant.role },
          context,
          { penalty_id: penaltyRows[0].id, check_out_id: checkOut.id },
        );
      }

      return checkOut;
    });
  }

  async cancelContract(id: string, reason?: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE contracts SET status='CANCELLED', cancelled_at=NOW(), cancellation_reason=$2
         WHERE id=$1 AND company_id=$3 RETURNING *`,
        [id, reason ?? null, this.tenant.companyId],
      );
      if (!rows[0]) throw new Error('Contract not found');
      return rows[0];
    });
  }

  /** Admin pre-programs renewal decision before notifying the resident. */
  setAdminRenewalDecision(contractId: string, decision: 'RENEW' | 'NOT_RENEW') {
    return this.db.withTenantClient(async (client) => {
      const adminDecision = decision === 'RENEW' ? 'APPROVED' : 'NOT_RENEWED';
      const { rows } = await client.query(
        `SELECT id FROM renewal_processes WHERE contract_id=$1 ORDER BY created_at DESC LIMIT 1`,
        [contractId],
      );
      if (rows[0]) {
        await client.query(
          `UPDATE renewal_processes SET admin_decision=$2, stage='ADMIN_DECIDED', updated_at=now() WHERE id=$1`,
          [rows[0].id, adminDecision],
        );
        return rows[0];
      }
      const { rows: ins } = await client.query(
        `INSERT INTO renewal_processes (contract_id, stage, admin_decision) VALUES ($1,'ADMIN_DECIDED',$2) RETURNING *`,
        [contractId, adminDecision],
      );
      return ins[0];
    });
  }

  /** Contracts expiring within the next N days (default 15). */
  getExpiringContracts(days = 15) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT c.id, c.end_date, c.monthly_rent, c.status,
                u.first_name, u.last_name,
                r.name AS room_name, p.name AS property_name,
                rp.admin_decision, rp.stage AS renewal_stage
           FROM contracts c
           JOIN residents res ON res.id = c.resident_id
           JOIN users u ON u.id = res.user_id
           JOIN rooms r ON r.id = c.room_id
           JOIN properties p ON p.id = r.property_id
           LEFT JOIN LATERAL (
             SELECT admin_decision, stage FROM renewal_processes
             WHERE contract_id=c.id ORDER BY created_at DESC LIMIT 1
           ) rp ON true
          WHERE c.company_id=$1
            AND c.status IN ('ACTIVE','SIGNED')
            AND c.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + $2::int
          ORDER BY c.end_date ASC`,
        [this.tenant.companyId, days],
      );
      return rows;
    });
  }

  updateContract(id: string, dto: { start_date?: string; end_date?: string; monthly_rent?: number; notes?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE contracts SET
           start_date=COALESCE($2,start_date),
           end_date=COALESCE($3,end_date),
           monthly_rent=COALESCE($4,monthly_rent)
         WHERE id=$1 AND company_id=$5 RETURNING *`,
        [id, dto.start_date ?? null, dto.end_date ?? null, dto.monthly_rent ?? null, this.tenant.companyId],
      );
      if (!rows[0]) throw new Error('Contract not found');
      const contract = rows[0];

      // Only regenerate payments when dates changed, NOT when only monthly_rent changed.
      // This preserves historical accuracy: past payments keep the rent that was charged at the time.
      const datesChanged = dto.start_date != null || dto.end_date != null;
      if (datesChanged) {
        const startDate = new Date(contract.start_date);
        const endDate = new Date(contract.end_date);
        const today = new Date();
        const cutoff = endDate < today ? endDate : today;

        // Build set of months that should exist within the new date range
        const requiredMonths = new Set<string>();
        let d = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1));
        while (d <= cutoff) {
          requiredMonths.add(d.toISOString().slice(0, 10));
          d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
        }

        // Fetch existing auto-payments to preserve their amounts (historical accuracy)
        const { rows: existing } = await client.query(
          `SELECT id, payment_date, amount FROM payments WHERE contract_id=$1 AND obligation_id IS NULL`,
          [id],
        );
        const existingByMonth = new Map(
          existing.map(p => [new Date(p.payment_date).toISOString().slice(0, 8), { id: p.id, amount: Number(p.amount) }]),
        );

        // Delete payments outside the new date range
        for (const p of existing) {
          const month = new Date(p.payment_date).toISOString().slice(0, 7) + '-01';
          if (!requiredMonths.has(month)) {
            await client.query(`DELETE FROM incomes WHERE company_id=$1 AND payment_id=$2`, [this.tenant.companyId, p.id]);
            await client.query(`DELETE FROM payments WHERE id=$1`, [p.id]);
          }
        }

        // Insert payments for months that don't exist yet (use current rent for new months only)
        const rent = Number(contract.monthly_rent);
        for (const month of requiredMonths) {
          const key = month.slice(0, 7); // YYYY-MM
          if (!existingByMonth.has(key)) {
            await client.query(
              `INSERT INTO payments (company_id, contract_id, resident_id, amount, payment_date, method, status, confirmed_at)
               VALUES ($1,$2,$3,$4,$5,'TRANSFER','CONFIRMED',NOW())`,
              [this.tenant.companyId, id, contract.resident_id, rent, month],
            );
          }
        }
      }

      return contract;
    });
  }
}
