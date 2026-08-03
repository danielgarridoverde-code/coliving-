import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../../common/database/database.service';
import { TenantContext } from '../../common/tenancy/tenant-context';
import { DomainEventBus } from '../../common/events/event-bus.service';
import { DomainEvent } from '../../common/events/domain-events';
import { RecordPaymentDto, CreateExpenseDto } from './dto/record-payment.dto';
import { NotifyService } from '../../common/notify/notify.service';
import { EmailService } from '../../common/email/email.service';

@Injectable()
export class FinanceOpsService {
  constructor(
    private readonly db: DatabaseService,
    private readonly tenant: TenantContext,
    private readonly bus: DomainEventBus,
    private readonly notify: NotifyService,
    private readonly email: EmailService,
  ) {}

  private actor() {
    return { user_id: this.tenant.userId, role: this.tenant.role };
  }

  // ---------------------------------------------------------------------
  // Payments / obligations
  // ---------------------------------------------------------------------

  async createObligation(dto: { contract_id: string; due_date: string; amount_due: number; description?: string }) {
    return this.db.withTenantClient(async (client) => {
      // RLS-filtered lookup: if contract belongs to a different company, this returns 0 rows
      const { rows: contractCheck } = await client.query(
        `SELECT id FROM contracts WHERE id=$1`,
        [dto.contract_id],
      );
      if (!contractCheck[0]) throw new NotFoundException('Contract not found');
      const { rows } = await client.query(
        `INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, description, status)
         VALUES ($1,$2,$3,$4,$5,'PENDING')
         RETURNING *`,
        [this.tenant.companyId, dto.contract_id, dto.due_date, dto.amount_due, dto.description ?? null],
      );
      return rows[0];
    });
  }

  async listObligations(contractId?: string, status?: string, limit = 50, offset = 0) {
    return this.db.withTenantReadClient(async (client) => {
      const clauses: string[] = [];
      const params: unknown[] = [];
      params.push(this.tenant.companyId); clauses.push(`po.company_id=$${params.length}`);
      if (contractId) { params.push(contractId); clauses.push(`po.contract_id=$${params.length}`); }
      if (status) { params.push(status); clauses.push(`po.status=$${params.length}`); }
      const where = `WHERE ${clauses.join(' AND ')}`;
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const { rows } = await client.query(
        `SELECT po.*, c.contract_number, c.property_id, c.room_id, c.resident_id,
                p.name AS property_name, r.name AS room_name,
                u.id AS resident_user_id, u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM payment_obligations po
           JOIN contracts c ON c.id = po.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = c.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY po.due_date
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
    });
  }

  async listPayments(contractId?: string, limit = 50, offset = 0) {
    return this.db.withTenantReadClient(async (client) => {
      const clauses: string[] = [];
      const params: unknown[] = [];
      params.push(this.tenant.companyId); clauses.push(`pay.company_id=$${params.length}`);
      if (contractId) { params.push(contractId); clauses.push(`pay.contract_id=$${params.length}`); }
      const where = `WHERE ${clauses.join(' AND ')}`;
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const { rows } = await client.query(
        `SELECT pay.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY pay.payment_date DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
    });
  }

  /**
   * Records a payment against an obligation (or freestanding), updates the
   * obligation's amount_paid/status, writes the matching `incomes` row, and
   * publishes PaymentReceived + IncomeRecorded — the sole inputs to the
   * financial_metric_snapshots computed by coliving-analytics.
   */
  async recordPayment(dto: RecordPaymentDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows: contractRows } = await client.query(`SELECT * FROM contracts WHERE id=$1`, [dto.contract_id]);
      const contract = contractRows[0];
      if (!contract) throw new NotFoundException('Contract not found');

      // El admin registra un pago que YA recibió → queda CONFIRMED de una vez
      // (para que le llegue el recibo al residente igual que al confirmar un auto-reporte).
      const { rows: paymentRows } = await client.query(
        `INSERT INTO payments (company_id, obligation_id, contract_id, resident_id, amount, payment_date, method, recorded_by, status, confirmed_at, confirmed_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'CONFIRMED',now(),$8) RETURNING *`,
        [this.tenant.companyId, dto.obligation_id ?? null, dto.contract_id, dto.resident_id, dto.amount, dto.payment_date, dto.method, this.tenant.userId],
      );
      const payment = paymentRows[0];

      let obligation: { id: string; status?: string } | undefined;
      if (dto.obligation_id) {
        await client.query(
          `SELECT id FROM payment_obligations WHERE id=$1 FOR UPDATE`,
          [dto.obligation_id],
        );
        const { rows } = await client.query(
          `UPDATE payment_obligations
              SET amount_paid = amount_paid + $2,
                  status = CASE WHEN amount_paid + $2 >= amount_due THEN 'PAID'
                                 WHEN amount_paid + $2 > 0 THEN 'PARTIAL'
                                 ELSE status END
            WHERE id=$1 RETURNING *`,
          [dto.obligation_id, dto.amount],
        );
        obligation = rows[0];
      }

      const { rows: incomeRows } = await client.query(
        `INSERT INTO incomes (company_id, property_id, room_id, contract_id, resident_id, type, amount, payment_id, income_date)
         VALUES ($1,$2,$3,$4,$5,'RENT',$6,$7,$8) RETURNING *`,
        [this.tenant.companyId, contract.property_id, contract.room_id, contract.id, contract.resident_id, dto.amount, payment.id, dto.payment_date],
      );

      const context = { contract_id: contract.id, room_id: contract.room_id, resident_id: contract.resident_id, property_id: contract.property_id };

      await this.bus.publish(
        DomainEvent.PAYMENT_RECEIVED,
        this.tenant.companyId,
        this.actor(),
        context,
        { payment_id: payment.id, obligation_id: dto.obligation_id, amount: dto.amount, obligation_status: obligation?.status },
      );
      await this.bus.publish(
        DomainEvent.INCOME_RECORDED,
        this.tenant.companyId,
        this.actor(),
        context,
        { income_id: incomeRows[0].id, type: 'RENT', amount: dto.amount, income_date: dto.payment_date },
      );

      // ── Recibo al RESIDENTE (best-effort) — mismo comprobante que al confirmar
      // un auto-reporte. Si el correo falla NO revierte el pago.
      try {
        const { rows: rcpt } = await client.query(
          `SELECT u.id AS user_id, u.email, u.first_name, u.last_name,
                  c.contract_number, rm.name AS room_name, pr.name AS property_name,
                  po.due_date
             FROM contracts c
             JOIN residents res ON res.id = c.resident_id
             JOIN users u ON u.id = res.user_id
             LEFT JOIN rooms rm ON rm.id = c.room_id
             LEFT JOIN properties pr ON pr.id = c.property_id
             LEFT JOIN payment_obligations po ON po.id = $2
            WHERE c.id = $1`,
          [dto.contract_id, dto.obligation_id ?? null],
        );
        const r = rcpt[0];
        if (r?.email) {
          const methodLabels: Record<string, string> = { CASH: 'Efectivo', ZELLE: 'Zelle', TRANSFER: 'Transferencia', CARD: 'Tarjeta', OTHER: 'Otro' };
          const fmt = (d: string) => new Date(d).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
          const amountFmt = `$${Number(dto.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
          await this.email.send({
            to: r.email,
            subject: `✅ Recibo de pago ${amountFmt} — LoLô Co-Living`,
            html: this.email.receiptHtml({
              firstName: r.first_name ?? '', lastName: r.last_name ?? '',
              room: r.room_name ?? '', property: r.property_name ?? 'LoLô Co-Living',
              contractNumber: r.contract_number ?? '', amount: amountFmt,
              method: methodLabels[dto.method] ?? dto.method,
              paymentDate: fmt(dto.payment_date), confirmedAt: fmt(new Date().toISOString()),
              receiptNumber: `REC-${String(payment.id).slice(0, 8).toUpperCase()}`,
              period: r.due_date ? fmt(r.due_date) : fmt(dto.payment_date),
            }),
          });
          await client.query(`UPDATE payments SET receipt_sent_at=now() WHERE id=$1`, [payment.id]);
          this.notify.send({ companyId: this.tenant.companyId, userId: r.user_id, title: '✅ Pago registrado', message: `Registramos tu pago de ${amountFmt}. Revisa tu recibo en el portal.`, type: 'PAYMENT_CONFIRMED', email: r.email });
        }
      } catch (err) {
        console.error(`[recordPayment] recibo al residente falló (pago ${payment.id} igual quedó registrado):`, err instanceof Error ? err.message : err);
      }

      return payment;
    });
  }

  /** RESIDENT: report they made a payment → notifies admin, awaits confirmation. */
  async selfReportPayment(dto: { obligation_id: string; method: string; reference?: string }) {
    return this.db.withTenantClient(async (client) => {
      // Load obligation + contract + resident from the caller's resident record
      const { rows: oblRows } = await client.query(
        `SELECT po.*, c.contract_number, c.room_id, c.property_id,
                r.id AS resident_id, r.user_id,
                u.first_name, u.last_name, u.email,
                rm.name AS room_name, pr.name AS property_name
           FROM payment_obligations po
           JOIN contracts c ON c.id = po.contract_id
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN properties pr ON pr.id = c.property_id
          WHERE po.id = $1
            AND r.user_id = $2
            AND po.status IN ('PENDING','OVERDUE','PARTIAL')`,
        [dto.obligation_id, this.tenant.userId],
      );
      if (!oblRows[0]) throw new NotFoundException('Obligación no encontrada o ya está pagada');
      const o = oblRows[0];

      const notes = `[SELF_REPORTED]${dto.reference ? ' Ref: ' + dto.reference : ''}`;
      const today = new Date().toISOString().slice(0, 10);

      const { rows: payRows } = await client.query(
        `INSERT INTO payments (company_id, obligation_id, contract_id, resident_id, amount, payment_date, method, notes, recorded_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [this.tenant.companyId, o.id, o.contract_id, o.resident_id,
         o.amount_due, today, dto.method, notes, this.tenant.userId],
      );
      const payment = payRows[0];

      // Notify admin users of this company
      const { rows: admins } = await client.query(
        `SELECT u.email, u.first_name FROM users u
          WHERE u.company_id=$1 AND u.role IN ('ADMIN','OWNER') AND u.status='ACTIVE' AND u.deleted_at IS NULL
          LIMIT 5`,
        [this.tenant.companyId],
      );

      const methodLabels: Record<string, string> = { CASH: 'Efectivo', ZELLE: 'Zelle', TRANSFER: 'Transferencia', CARD: 'Tarjeta', OTHER: 'Otro' };
      const amountFmt = `$${Number(o.amount_due).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
      const adminUrl = `https://lolocoliving.com/admin/finance/payments`;

      // El email es "best effort": si falla NO debe revertir el pago ni dar 500.
      // (Antes estaba sin try/catch dentro de la transacción → un fallo de email
      //  reventaba el registro del pago.)
      for (const admin of admins) {
        try {
          await this.email.send({
            to: admin.email,
            subject: `💰 ${o.first_name} ${o.last_name} reportó un pago de ${amountFmt}`,
            html: this.email.paymentReportedHtml({
              firstName: o.first_name ?? 'Residente',
              lastName: o.last_name ?? '',
              room: o.room_name ?? o.room_id ?? '',
              amount: amountFmt,
              method: methodLabels[dto.method] ?? dto.method,
              reference: dto.reference ?? '',
              adminUrl,
              paymentId: payment.id,
            }),
          });
        } catch (err) {
          console.error(`[selfReportPayment] email a ${admin.email} falló (pago ${payment.id} igual quedó guardado):`, err instanceof Error ? err.message : err);
        }
      }

      return { payment_id: payment.id, status: 'PENDING_CONFIRMATION', amount: o.amount_due };
    });
  }

  /** Returns HTML receipt for a confirmed payment (owner: RESIDENT of that payment, or ADMIN). */
  async getPaymentReceipt(paymentId: string): Promise<string> {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `SELECT pay.*, c.contract_number, c.room_id,
                u.first_name, u.last_name,
                rm.name AS room_name, pr.name AS property_name,
                po.due_date
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN properties pr ON pr.id = c.property_id
           LEFT JOIN payment_obligations po ON po.id = pay.obligation_id
          WHERE pay.id = $1`,
        [paymentId],
      );
      if (!rows[0]) throw new NotFoundException('Payment not found');
      const p = rows[0];

      // RESIDENT can only see their own payment
      if (this.tenant.role === 'RESIDENT' && p.resident_id !== this.tenant.userId) {
        throw new ForbiddenException();
      }

      const methodLabels: Record<string, string> = { CASH: 'Efectivo', ZELLE: 'Zelle', TRANSFER: 'Transferencia', CARD: 'Tarjeta', OTHER: 'Otro' };
      const fmt = (d: string) => new Date(d).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
      const receiptNumber = `REC-${String(p.id).slice(0, 8).toUpperCase()}`;
      const period = p.due_date ? fmt(p.due_date) : fmt(p.payment_date);

      return this.email.receiptHtml({
        firstName: p.first_name ?? '',
        lastName: p.last_name ?? '',
        room: p.room_name ?? '',
        property: p.property_name ?? 'LoLô Co-Living',
        contractNumber: p.contract_number ?? '',
        amount: `$${Number(p.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
        method: methodLabels[p.method] ?? p.method,
        paymentDate: fmt(p.payment_date),
        confirmedAt: p.confirmed_at ? fmt(p.confirmed_at) : fmt(p.payment_date),
        receiptNumber,
        period,
      });
    });
  }

  /** Structured JSON for the downloadable rent receipt PDF. */
  async getPaymentReceiptData(paymentId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT pay.*, c.contract_number, c.room_id,
                u.first_name, u.last_name, u.email, res.user_id,
                rm.name AS room_name, pr.name AS property_name, po.due_date
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN properties pr ON pr.id = c.property_id
           LEFT JOIN payment_obligations po ON po.id = pay.obligation_id
          WHERE pay.id = $1`,
        [paymentId],
      );
      if (!rows[0]) throw new NotFoundException('Payment not found');
      const p = rows[0];
      if (this.tenant.role === 'RESIDENT' && p.user_id !== this.tenant.userId) throw new ForbiddenException();
      return {
        type: 'RENT' as const,
        receiptNumber: `REC-${String(p.id).slice(0, 8).toUpperCase()}`,
        residentName: `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim(),
        email: p.email ?? '',
        room: p.room_name ?? '', property: p.property_name ?? 'LoLô Co-Living',
        contractNumber: p.contract_number ?? '',
        amount: Number(p.amount), method: p.method,
        paymentDate: p.payment_date, confirmedAt: p.confirmed_at ?? p.payment_date,
        dueDate: p.due_date, status: p.status,
      };
    });
  }

  /** Structured JSON for the deposit / move-out refund receipt PDF. */
  async getDepositReceiptData(depositId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT d.*, u.first_name, u.last_name, u.email, res.user_id,
                rm.name AS room_name, pr.name AS property_name, c.contract_number
           FROM deposits d
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
           JOIN contracts c ON c.id = d.contract_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN properties pr ON pr.id = c.property_id
          WHERE d.id = $1`,
        [depositId],
      );
      if (!rows[0]) throw new NotFoundException('Deposit not found');
      const d = rows[0];
      if (this.tenant.role === 'RESIDENT' && d.user_id !== this.tenant.userId) throw new ForbiddenException();

      // Itemized retentions live in deposit_deductions (the existing statement system).
      const { rows: ded } = await client.query(
        `SELECT description, category, amount FROM deposit_deductions WHERE deposit_id=$1 ORDER BY created_at ASC`,
        [d.id],
      );
      const items = ded.map(x => ({ description: x.description || x.category || 'Retención', amount: Number(x.amount) }));
      const deductionTotal = items.reduce((sum, i) => sum + i.amount, 0);
      const returned = Math.max(0, Number(d.amount) - deductionTotal);
      const settled = items.length > 0 || ['SETTLED', 'FULL_RETURN', 'PARTIAL_RETURN', 'RETAINED', 'ACKNOWLEDGED'].includes(d.status);
      return {
        type: settled ? ('REFUND' as const) : ('DEPOSIT' as const),
        receiptNumber: `DEP-${String(d.id).slice(0, 8).toUpperCase()}`,
        residentName: `${d.first_name ?? ''} ${d.last_name ?? ''}`.trim(),
        email: d.email ?? '',
        room: d.room_name ?? '', property: d.property_name ?? 'LoLô Co-Living',
        contractNumber: d.contract_number ?? '',
        depositTotal: Number(d.amount),
        deductionItems: items,
        deductionTotal,
        returnedAmount: returned,
        status: d.status,
        settledAt: d.statement_sent_at ?? d.resident_acknowledged_at,
        notes: d.notes ?? '',
      };
    });
  }

  /** Manually register a deposit for an existing contract (for residents already renting). */
  async createDeposit(dto: { contract_id: string; amount: number }) {
    return this.db.withTenantClient(async (client) => {
      const { rows: c } = await client.query(`SELECT resident_id FROM contracts WHERE id=$1 AND company_id=$2`, [dto.contract_id, this.tenant.companyId]);
      if (!c[0]) throw new NotFoundException('Contract not found');
      const { rows } = await client.query(
        `INSERT INTO deposits (company_id, contract_id, resident_id, amount, status)
         VALUES ($1,$2,$3,$4,'PENDING')
         ON CONFLICT (contract_id) DO UPDATE SET amount=EXCLUDED.amount
         RETURNING *`,
        [this.tenant.companyId, dto.contract_id, c[0].resident_id, dto.amount],
      );
      const deposit = rows[0];

      // Comprobante de recepción: notificación in-app + correo (best-effort, no rompe la operación).
      const { rows: infoRows } = await client.query(
        `SELECT u.id AS user_id, u.first_name, u.last_name, u.email,
                rm.name AS room_name, pr.name AS property_name, ct.contract_number
           FROM deposits d
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
           JOIN contracts ct ON ct.id = d.contract_id
           LEFT JOIN rooms rm ON rm.id = ct.room_id
           LEFT JOIN properties pr ON pr.id = ct.property_id
          WHERE d.id = $1`,
        [deposit.id],
      );
      const info = infoRows[0];
      if (info) {
        const money = (n: number) => `$${Number(n).toFixed(2)}`;
        this.notify
          .send({
            companyId: this.tenant.companyId,
            userId: info.user_id,
            title: 'Depósito de garantía recibido',
            message: `Confirmamos la recepción de tu depósito de garantía por ${money(Number(deposit.amount))}.`,
            type: 'DEPOSIT_RECEIVED',
          })
          .catch(() => undefined);

        if (info.email) {
          const html = this.email.depositReceivedHtml({
            firstName: info.first_name ?? '',
            lastName: info.last_name ?? '',
            room: info.room_name ?? '',
            property: info.property_name ?? 'LoLô Co-Living',
            contractNumber: info.contract_number ?? '',
            receiptNumber: `DEP-${String(deposit.id).slice(0, 8).toUpperCase()}`,
            date: new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
            amount: money(Number(deposit.amount)),
          });
          this.email
            .send({
              to: info.email,
              subject: 'Recibo de tu depósito de garantía — LoLô Co-Living',
              html,
            })
            .catch(() => undefined);
        }
      }

      return { ...deposit, email_sent_to: info?.email ?? null };
    });
  }

  // ---------------------------------------------------------------------
  // Expenses
  // ---------------------------------------------------------------------

  async createExpense(dto: CreateExpenseDto) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO expenses (company_id, property_id, room_id, category, amount, expense_date, vendor, responsible)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [this.tenant.companyId, dto.property_id, dto.room_id ?? null, dto.category, dto.amount, dto.expense_date, dto.vendor ?? null, this.tenant.userId],
      );
      const expense = rows[0];

      // Registrar el proveedor para reusarlo después (solo escribirlo una vez).
      const vendorName = (dto.vendor ?? '').trim();
      if (vendorName) {
        await client.query(
          `INSERT INTO providers (company_id, name) VALUES ($1,$2)
           ON CONFLICT (company_id, lower(name)) DO NOTHING`,
          [this.tenant.companyId, vendorName],
        );
      }

      await this.bus.publish(
        DomainEvent.EXPENSE_RECORDED,
        this.tenant.companyId,
        this.actor(),
        { property_id: dto.property_id, room_id: dto.room_id },
        { expense_id: expense.id, category: expense.category, amount: expense.amount, expense_date: expense.expense_date },
      );

      return expense;
    });
  }

  // ---------------------------------------------------------------------
  // Providers (proveedores) — lista reusable para Gastos
  // ---------------------------------------------------------------------

  async listProviders() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, name, phone, notes FROM providers WHERE company_id=$1 ORDER BY lower(name)`,
        [this.tenant.companyId],
      );
      return rows;
    });
  }

  async createProvider(dto: { name: string; phone?: string; notes?: string }) {
    const name = (dto.name ?? '').trim();
    if (!name) throw new BadRequestException('El nombre del proveedor es obligatorio');
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO providers (company_id, name, phone, notes) VALUES ($1,$2,$3,$4)
         ON CONFLICT (company_id, lower(name)) DO UPDATE SET
           phone = COALESCE(EXCLUDED.phone, providers.phone),
           notes = COALESCE(EXCLUDED.notes, providers.notes)
         RETURNING id, name, phone, notes`,
        [this.tenant.companyId, name, dto.phone ?? null, dto.notes ?? null],
      );
      return rows[0];
    });
  }

  async listExpenses(propertyId?: string, limit = 50, offset = 0) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [];
      const clauses: string[] = [];
      params.push(this.tenant.companyId); clauses.push(`e.company_id=$${params.length}`);
      if (propertyId) { params.push(propertyId); clauses.push(`e.property_id=$${params.length}`); }
      const where = `WHERE ${clauses.join(' AND ')}`;
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const { rows } = await client.query(
        `SELECT e.*, p.name AS property_name, r.name AS room_name,
                COUNT(*) OVER() AS total_count
           FROM expenses e
           JOIN properties p ON p.id = e.property_id
           LEFT JOIN rooms r ON r.id = e.room_id
           ${where}
          ORDER BY e.expense_date DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
    });
  }

  // ---------------------------------------------------------------------
  // Deposits
  // ---------------------------------------------------------------------

  async listDeposits(status?: string, limit = 50, offset = 0) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [];
      const clauses: string[] = [];
      params.push(this.tenant.companyId); clauses.push(`d.company_id=$${params.length}`);
      if (status) { params.push(status); clauses.push(`d.status=$${params.length}`); }
      const where = `WHERE ${clauses.join(' AND ')}`;
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const { rows } = await client.query(
        `SELECT d.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY d.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
    });
  }

  async getDeposit(contractId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(`SELECT * FROM deposits WHERE contract_id=$1`, [contractId]);
      if (!rows[0]) throw new NotFoundException('Deposit not found');
      return rows[0];
    });
  }

  /**
   * Manual settlement endpoint (admin can also rely on the automatic
   * settlement performed by DepositSettlementListener on CheckOutCompleted).
   */
  async settleDeposit(
    contractId: string,
    dto: number | { returned_amount?: number; deduction_items?: { description: string; amount: number }[]; notes?: string },
  ) {
    // Back-compat: a bare number means "returned amount, no itemization".
    const opts = typeof dto === 'number' ? { returned_amount: dto } : dto;
    const items = (opts.deduction_items ?? []).filter(i => i && Number(i.amount) > 0);
    const deductionTotal = items.reduce((s, i) => s + Number(i.amount || 0), 0);

    return this.db.withTenantClient(async (client) => {
      const { rows: depRows } = await client.query(`SELECT amount FROM deposits WHERE contract_id=$1`, [contractId]);
      if (!depRows[0]) throw new NotFoundException('Deposit not found');
      const total = Number(depRows[0].amount);
      // If items were given, the refund is total - deductions; otherwise use the explicit returned amount.
      const returnedAmount = items.length ? Math.max(0, total - deductionTotal) : Number(opts.returned_amount ?? 0);

      const { rows } = await client.query(
        `UPDATE deposits
            SET returned_amount=$2, refund_amount=$2,
                deduction_items=$3, deduction_total=$4, notes=COALESCE($5, notes),
                settled_at=now(), settled_by=$6,
                status = CASE WHEN $2 >= amount THEN 'FULL_RETURN'
                               WHEN $2 > 0 THEN 'PARTIAL_RETURN'
                               ELSE 'RETAINED' END
          WHERE contract_id=$1 RETURNING *`,
        [contractId, returnedAmount, JSON.stringify(items), deductionTotal, opts.notes ?? null, this.tenant.userId ?? null],
      );
      const deposit = rows[0];

      await this.bus.publish(
        DomainEvent.DEPOSIT_SETTLED,
        this.tenant.companyId,
        this.actor(),
        { contract_id: contractId, resident_id: deposit.resident_id },
        { deposit_id: deposit.id, returned_amount: returnedAmount, status: deposit.status },
      );

      return deposit;
    });
  }

  /**
   * One-click refund resolution for a deposit. Works ON TOP OF the existing
   * deposit_deductions system (which drives the refund receipt), so it never
   * diverges from what the receipt shows:
   *   - FULL:    return everything → clears retentions, returned = amount.
   *   - PARTIAL: honor the retentions already itemized → returned = amount − retentions.
   *   - RETAIN:  keep everything → single full-amount retention line, returned = 0.
   * Final status is derived (FULL_RETURN / PARTIAL_RETURN / RETAINED).
   */
  async refundDeposit(depositId: string, opts: { mode: 'FULL' | 'PARTIAL' | 'RETAIN'; notes?: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows: depRows } = await client.query(
        `SELECT id, contract_id, resident_id, amount FROM deposits WHERE id=$1`,
        [depositId],
      );
      if (!depRows[0]) throw new NotFoundException('Deposit not found');
      const dep = depRows[0];
      const total = Number(dep.amount);

      if (opts.mode === 'FULL') {
        // Devolver 100%: sin retenciones.
        await client.query(`DELETE FROM deposit_deductions WHERE deposit_id=$1`, [depositId]);
      } else if (opts.mode === 'RETAIN') {
        // Retener 100%: una sola línea de retención que cubre el monto completo.
        await client.query(`DELETE FROM deposit_deductions WHERE deposit_id=$1`, [depositId]);
        await client.query(
          `INSERT INTO deposit_deductions (company_id, deposit_id, description, category, amount, created_by)
           VALUES ($1,$2,$3,'OTHER',$4,$5)`,
          [this.tenant.companyId, depositId, 'Retención total del depósito', total, this.tenant.userId ?? null],
        );
      }
      // PARTIAL: se respetan las deducciones ya itemizadas por el admin.

      const { rows: sumRows } = await client.query(
        `SELECT COALESCE(SUM(amount),0) AS s FROM deposit_deductions WHERE deposit_id=$1`,
        [depositId],
      );
      const deductionTotal = Number(sumRows[0].s);
      const returned = Math.max(0, total - deductionTotal);
      const status = returned >= total ? 'FULL_RETURN' : returned > 0 ? 'PARTIAL_RETURN' : 'RETAINED';

      const { rows } = await client.query(
        `UPDATE deposits
            SET returned_amount=$2, refund_amount=$2, deduction_total=$3,
                notes=COALESCE($4, notes), settled_at=now(), settled_by=$5, status=$6
          WHERE id=$1 RETURNING *`,
        [depositId, returned, deductionTotal, opts.notes ?? null, this.tenant.userId ?? null, status],
      );
      const deposit = rows[0];

      // Datos para el recibo por correo (residente + habitación + retenciones itemizadas).
      const { rows: infoRows } = await client.query(
        `SELECT u.id AS user_id, u.first_name, u.last_name, u.email,
                rm.name AS room_name, pr.name AS property_name, c.contract_number
           FROM deposits d
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
           JOIN contracts c ON c.id = d.contract_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN properties pr ON pr.id = c.property_id
          WHERE d.id = $1`,
        [depositId],
      );
      const { rows: dedItems } = await client.query(
        `SELECT description, category, amount FROM deposit_deductions WHERE deposit_id=$1 ORDER BY created_at ASC`,
        [depositId],
      );

      // Notificación in-app + recibo por email (Resend). El email es best-effort: no rompe la operación.
      const money = (n: number) => `$${Number(n).toFixed(2)}`;
      const info = infoRows[0];
      if (info) {
        const summary =
          `Depósito ${money(total)} · Retenido ${money(deductionTotal)} · Devuelto ${money(returned)}.`;
        this.notify
          .send({
            companyId: this.tenant.companyId,
            userId: info.user_id,
            title: 'Recibo de devolución de depósito',
            message: summary,
            type: 'DEPOSIT_REFUND',
          })
          .catch(() => undefined);

        if (info.email) {
          const html = this.email.depositRefundHtml({
            firstName: info.first_name ?? '',
            lastName: info.last_name ?? '',
            room: info.room_name ?? '',
            property: info.property_name ?? 'LoLô Co-Living',
            contractNumber: info.contract_number ?? '',
            receiptNumber: `DEP-${String(depositId).slice(0, 8).toUpperCase()}`,
            date: new Date().toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' }),
            depositTotal: money(total),
            deductions: dedItems.map((x: { description?: string; category?: string; amount: number }) => ({
              description: x.description || x.category || 'Retención',
              amount: money(Number(x.amount)),
            })),
            deductionTotal: money(deductionTotal),
            returnedAmount: money(returned),
            mode: opts.mode,
          });
          this.email
            .send({
              to: info.email,
              subject:
                opts.mode === 'RETAIN'
                  ? 'Resolución de tu depósito de garantía — LoLô Co-Living'
                  : 'Recibo de devolución de tu depósito — LoLô Co-Living',
              html,
            })
            .catch(() => undefined);
        }
      }

      await this.bus.publish(
        DomainEvent.DEPOSIT_SETTLED,
        this.tenant.companyId,
        this.actor(),
        { contract_id: dep.contract_id, resident_id: dep.resident_id },
        { deposit_id: depositId, returned_amount: returned, status },
      );

      return { ...deposit, email_sent_to: info?.email ?? null };
    });
  }

  /**
   * DESHACER una liquidación de depósito: lo devuelve a RETENIDO (status PENDING),
   * borra las deducciones/retenciones itemizadas y limpia los campos de liquidación.
   * (refund_amount/balance_due son columnas generadas → se recalculan solas.)
   */
  async revertDeposit(depositId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `SELECT id, contract_id, resident_id, status FROM deposits WHERE id=$1 AND company_id=$2`,
        [depositId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Depósito no encontrado');
      const dep = rows[0];
      if (dep.status === 'PENDING') {
        throw new BadRequestException('Este depósito no está liquidado; no hay nada que deshacer.');
      }

      await client.query(`DELETE FROM deposit_deductions WHERE deposit_id=$1`, [depositId]);
      const { rows: updated } = await client.query(
        `UPDATE deposits
            SET status='PENDING', returned_amount=0, deduction_total=0, deduction_items='[]'::jsonb,
                settled_at=NULL, settled_by=NULL, statement_sent_at=NULL,
                resident_acknowledged_at=NULL, resident_acknowledgment_name=NULL, notes=NULL
          WHERE id=$1 RETURNING *`,
        [depositId],
      );

      await this.bus.publish(
        DomainEvent.DEPOSIT_SETTLED,
        this.tenant.companyId,
        this.actor(),
        { contract_id: dep.contract_id, resident_id: dep.resident_id },
        { deposit_id: depositId, reverted: true, status: 'PENDING' },
      );

      return updated[0];
    });
  }

  /** Editar el monto de un depósito existente (solo si NO está liquidado). */
  async updateDepositAmount(depositId: string, amount: number) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `SELECT status FROM deposits WHERE id=$1 AND company_id=$2`,
        [depositId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Depósito no encontrado');
      if (['FULL_RETURN', 'PARTIAL_RETURN', 'RETAINED', 'SETTLED', 'ACKNOWLEDGED'].includes(rows[0].status)) {
        throw new BadRequestException('No se puede editar el monto de un depósito ya liquidado. Deshaz la liquidación primero.');
      }
      if (!(Number(amount) >= 0)) throw new BadRequestException('Monto inválido');
      const { rows: up } = await client.query(
        `UPDATE deposits SET amount=$2 WHERE id=$1 RETURNING *`,
        [depositId, Number(amount)],
      );
      return up[0];
    });
  }

  /**
   * Vista previa del prorrateo de salida (no escribe nada). Calcula con DÍAS
   * REALES del mes de salida: prorrateo = renta ÷ díasDelMes × díasOcupados,
   * donde díasOcupados = día del mes de la fecha de salida (del 1 al día N).
   */
  async moveOutPreview(contractId: string, exitDate: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `SELECT c.id, c.monthly_rent, c.room_id, c.resident_id, c.start_date, c.end_date,
                rm.name AS room_name, u.first_name, u.last_name,
                d.id AS deposit_id, d.amount AS deposit_amount, d.status AS deposit_status
           FROM contracts c
           JOIN residents r ON r.id = c.resident_id
           JOIN users u ON u.id = r.user_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN deposits d ON d.contract_id = c.id
          WHERE c.id=$1 AND c.company_id=$2`,
        [contractId, this.tenant.companyId],
      );
      if (!rows[0]) throw new NotFoundException('Contrato no encontrado');
      const c = rows[0];
      const [y, m, day] = exitDate.slice(0, 10).split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const daysOccupied = Math.min(day, daysInMonth);
      const monthlyRent = Number(c.monthly_rent);
      const prorated = Math.round((monthlyRent / daysInMonth) * daysOccupied * 100) / 100;
      return {
        contract_id: c.id,
        resident_name: [c.first_name, c.last_name].filter(Boolean).join(' '),
        room_name: c.room_name,
        exit_date: exitDate.slice(0, 10),
        monthly_rent: monthlyRent,
        days_in_month: daysInMonth,
        days_occupied: daysOccupied,
        prorated_rent: prorated,
        deposit_id: c.deposit_id,
        deposit_amount: c.deposit_amount != null ? Number(c.deposit_amount) : 0,
        deposit_status: c.deposit_status ?? null,
      };
    });
  }

  /**
   * Ejecuta la SALIDA de un residente (salida anticipada):
   *  - Prorratea la renta del mes con días reales.
   *  - El cobro prorrateado va al DEPÓSITO (deducción) o lo PAGA el residente (obligación), o NONE.
   *  - Agrega deducciones adicionales al depósito (daños, limpieza…).
   *  - Liquida el depósito (devuelve = depósito − deducciones) y deja el desglose.
   *  - Finaliza el contrato, libera la habitación y marca move_out_date.
   */
  async moveOut(
    contractId: string,
    dto: {
      exit_date: string;
      charge_source: 'DEPOSIT' | 'RESIDENT' | 'NONE';
      extra_deductions?: { description: string; amount: number }[];
      notes?: string;
    },
  ) {
    return this.db.withTenantClient(async (client) => {
      const { rows: cRows } = await client.query(
        `SELECT c.id, c.monthly_rent, c.room_id, c.resident_id, c.status,
                d.id AS deposit_id, d.amount AS deposit_amount
           FROM contracts c
           LEFT JOIN deposits d ON d.contract_id = c.id
          WHERE c.id=$1 AND c.company_id=$2`,
        [contractId, this.tenant.companyId],
      );
      if (!cRows[0]) throw new NotFoundException('Contrato no encontrado');
      const c = cRows[0];
      const exit = dto.exit_date.slice(0, 10);
      const [y, m, day] = exit.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const daysOccupied = Math.min(day, daysInMonth);
      const monthlyRent = Number(c.monthly_rent);
      const prorated = Math.round((monthlyRent / daysInMonth) * daysOccupied * 100) / 100;
      const extras = (dto.extra_deductions ?? []).filter((x) => x.description?.trim() && Number(x.amount) > 0);

      const uid = this.tenant.userId ?? null;
      let depositRefund: number | null = null;
      let depositDeductionTotal = 0;
      let residentCharge = 0;

      // 1) Deducciones al depósito (si hay depósito).
      if (c.deposit_id) {
        if (dto.charge_source === 'DEPOSIT' && prorated > 0) {
          await client.query(
            `INSERT INTO deposit_deductions (company_id, deposit_id, description, category, amount, created_by)
             VALUES ($1,$2,$3,'OTHER',$4,$5)`,
            [this.tenant.companyId, c.deposit_id, `Renta prorrateada · ${daysOccupied} días`, prorated, uid],
          );
        }
        for (const e of extras) {
          await client.query(
            `INSERT INTO deposit_deductions (company_id, deposit_id, description, category, amount, created_by)
             VALUES ($1,$2,$3,'OTHER',$4,$5)`,
            [this.tenant.companyId, c.deposit_id, e.description.trim(), Number(e.amount), uid],
          );
        }
        const { rows: sumRows } = await client.query(
          `SELECT COALESCE(SUM(amount),0) AS s FROM deposit_deductions WHERE deposit_id=$1`,
          [c.deposit_id],
        );
        depositDeductionTotal = Number(sumRows[0].s);
        const depTotal = Number(c.deposit_amount);
        const returned = Math.max(0, depTotal - depositDeductionTotal);
        const status = returned >= depTotal ? 'FULL_RETURN' : returned > 0 ? 'PARTIAL_RETURN' : 'RETAINED';
        await client.query(
          `UPDATE deposits SET returned_amount=$2, deduction_total=$3, settled_at=now(), settled_by=$4, status=$5,
                  notes=COALESCE($6, notes) WHERE id=$1`,
          [c.deposit_id, returned, depositDeductionTotal, uid, status, dto.notes ?? null],
        );
        depositRefund = returned;
      }

      // 2) Si el residente paga el prorrateo → obligación de pago.
      if (dto.charge_source === 'RESIDENT' && prorated > 0) {
        residentCharge = prorated;
        await client.query(
          `INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, status, description)
           VALUES ($1,$2,$3,$4,'PENDING',$5)`,
          [this.tenant.companyId, contractId, exit, prorated, `Renta prorrateada de salida · ${daysOccupied} días`],
        );
      }

      // 3) Finalizar contrato + liberar habitación + fecha de salida del residente.
      await client.query(`UPDATE contracts SET status='FINISHED', end_date=$2 WHERE id=$1`, [contractId, exit]);
      if (c.room_id) {
        await client.query(`UPDATE rooms SET status='AVAILABLE' WHERE id=$1`, [c.room_id]);
      }
      await client.query(
        `UPDATE residents SET move_out_date=$2, status='EGRESSED' WHERE id=$1`,
        [c.resident_id, exit],
      );

      return {
        contract_id: contractId,
        exit_date: exit,
        days_occupied: daysOccupied,
        days_in_month: daysInMonth,
        prorated_rent: prorated,
        charge_source: dto.charge_source,
        resident_charge: residentCharge,
        deposit_deduction_total: depositDeductionTotal,
        deposit_refund: depositRefund,
      };
    });
  }


  // ─── Payment confirmation ──────────────────────────────────────────────────

  async confirmPayment(paymentId: string) {
    return this.db.withTenantClient(async (client) => {
      if (this.tenant.role !== 'OWNER' && this.tenant.role !== 'SYSTEM') {
        const { rows } = await client.query(
          `SELECT id FROM admin_module_permissions WHERE company_id=$1 AND admin_user_id=$2 AND module='payments:confirm'`,
          [this.tenant.companyId, this.tenant.userId],
        );
        if (!rows[0]) throw new ForbiddenException('No tienes permiso para confirmar pagos');
      }

      const { rows: payRows } = await client.query(
        `UPDATE payments
            SET status='CONFIRMED', confirmed_at=now(), confirmed_by=$2
          WHERE id=$1 AND company_id=$3
          RETURNING *`,
        [paymentId, this.tenant.userId, this.tenant.companyId],
      );
      if (!payRows[0]) throw new NotFoundException('Payment not found');
      const payment = payRows[0];

      // Al confirmar, la OBLIGACIÓN debe quedar pagada. Antes no se actualizaba →
      // el residente seguía viendo la renta como pendiente aunque ya la pagó y el
      // admin la confirmó. Recalcular desde la suma de pagos CONFIRMED es
      // idempotente (no doble-cuenta si se re-confirma).
      if (payment.obligation_id) {
        await client.query(
          `UPDATE payment_obligations po
              SET amount_paid = COALESCE((SELECT SUM(amount) FROM payments WHERE obligation_id=po.id AND status='CONFIRMED'),0),
                  status = CASE
                    WHEN COALESCE((SELECT SUM(amount) FROM payments WHERE obligation_id=po.id AND status='CONFIRMED'),0) >= po.amount_due THEN 'PAID'
                    WHEN COALESCE((SELECT SUM(amount) FROM payments WHERE obligation_id=po.id AND status='CONFIRMED'),0) > 0 THEN 'PARTIAL'
                    ELSE po.status END
            WHERE po.id = $1`,
          [payment.obligation_id],
        );
      }

      const { rows: resident } = await client.query(
        `SELECT u.id AS user_id, u.email, u.first_name, u.last_name,
                c.contract_number, pay.amount, pay.method,
                rm.name AS room_name, pr.name AS property_name,
                po.due_date
           FROM payments pay
           JOIN contracts c ON c.id = pay.contract_id
           JOIN residents res ON res.id = pay.resident_id
           JOIN users u ON u.id = res.user_id
           LEFT JOIN rooms rm ON rm.id = c.room_id
           LEFT JOIN properties pr ON pr.id = c.property_id
           LEFT JOIN payment_obligations po ON po.id = pay.obligation_id
          WHERE pay.id = $1`,
        [paymentId],
      );

      if (resident[0]) {
        const { user_id, email, first_name, last_name, contract_number, amount, room_name, property_name, due_date } = resident[0];
        const title = '✅ Pago confirmado';
        const amountFmt = `$${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
        const message = `Hola ${first_name}, confirmamos tu pago de ${amountFmt}. Revisa tu recibo en el portal.`;

        await client.query(
          `INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
           VALUES ($1,$2,$3,$4,'PAYMENT_CONFIRMED','IN_APP','PENDING',now())`,
          [this.tenant.companyId, user_id, title, message],
        );

        await client.query(`UPDATE payments SET receipt_sent_at=now() WHERE id=$1`, [paymentId]);

        if (email) {
          const methodLabels: Record<string, string> = { CASH: 'Efectivo', ZELLE: 'Zelle', TRANSFER: 'Transferencia', CARD: 'Tarjeta', OTHER: 'Otro' };
          const fmt = (d: string) => new Date(d).toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
          // Best-effort: si el correo/notif falla NO debe revertir la confirmación
          // del pago (antes estaba sin try/catch dentro de la transacción → un fallo
          // de email daba 500 y el admin no podía confirmar).
          try {
            await this.email.send({
              to: email,
              subject: `✅ Recibo de pago ${amountFmt} — LoLô Co-Living`,
              html: this.email.receiptHtml({
                firstName: first_name ?? '',
                lastName: last_name ?? '',
                room: room_name ?? '',
                property: property_name ?? 'LoLô Co-Living',
                contractNumber: contract_number ?? '',
                amount: amountFmt,
                method: methodLabels[payment.method] ?? payment.method,
                paymentDate: fmt(payment.payment_date),
                confirmedAt: fmt(new Date().toISOString()),
                receiptNumber: `REC-${String(payment.id).slice(0, 8).toUpperCase()}`,
                period: due_date ? fmt(due_date) : fmt(payment.payment_date),
              }),
            });
            this.notify.send({ companyId: this.tenant.companyId, userId: user_id, title, message, type: 'PAYMENT_CONFIRMED', email });
          } catch (err) {
            console.error(`[confirmPayment] recibo/notif al residente falló (pago ${paymentId} igual quedó CONFIRMED):`, err instanceof Error ? err.message : err);
          }
        }
      }

      return payment;
    });
  }

  // ─── Deposit deductions & settlement ─────────────────────────────────────────

  async listDepositDeductions(depositId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows } = await client.query(
        `SELECT dd.*, u.first_name AS created_by_name
           FROM deposit_deductions dd
           LEFT JOIN users u ON u.id = dd.created_by
          WHERE dd.deposit_id = $1
          ORDER BY dd.created_at`,
        [depositId],
      );
      return rows;
    });
  }

  async addDepositDeduction(depositId: string, dto: { description: string; category: string; amount: number }) {
    return this.db.withTenantClient(async (client) => {
      const { rows: depRows } = await client.query(`SELECT id FROM deposits WHERE id=$1`, [depositId]);
      if (!depRows[0]) throw new NotFoundException('Deposit not found');

      const { rows } = await client.query(
        `INSERT INTO deposit_deductions (company_id, deposit_id, description, category, amount, created_by)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [this.tenant.companyId, depositId, dto.description, dto.category, dto.amount, this.tenant.userId],
      );
      const deduction = rows[0];

      // Recompute deduction_total on deposits
      await client.query(
        `UPDATE deposits
            SET deduction_total = (SELECT COALESCE(SUM(amount),0) FROM deposit_deductions WHERE deposit_id=$1)
          WHERE id=$1`,
        [depositId],
      );

      return deduction;
    });
  }

  async removeDepositDeduction(depositId: string, deductionId: string) {
    return this.db.withTenantClient(async (client) => {
      await client.query(
        `DELETE FROM deposit_deductions WHERE id=$1 AND deposit_id=$2`,
        [deductionId, depositId],
      );

      await client.query(
        `UPDATE deposits
            SET deduction_total = (SELECT COALESCE(SUM(amount),0) FROM deposit_deductions WHERE deposit_id=$1)
          WHERE id=$1`,
        [depositId],
      );

      return { deleted: true };
    });
  }

  async getDepositStatement(depositId: string) {
    return this.db.withTenantReadClient(async (client) => {
      const { rows: depRows } = await client.query(
        `SELECT d.*,
                c.contract_number, c.property_id, c.room_id, c.start_date, c.end_date,
                p.name AS property_name, ro.name AS room_name,
                u.first_name, u.last_name, u.email
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms ro ON ro.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE d.id = $1`,
        [depositId],
      );
      if (!depRows[0]) throw new NotFoundException('Deposit not found');
      const deposit = depRows[0];

      const { rows: deductions } = await client.query(
        `SELECT * FROM deposit_deductions WHERE deposit_id=$1 ORDER BY created_at`,
        [depositId],
      );

      return { deposit, deductions };
    });
  }

  async sendDepositStatement(depositId: string) {
    return this.db.withTenantClient(async (client) => {
      const { deposit, deductions } = await this.getDepositStatement(depositId);
      const refund = Number(deposit.refund_amount ?? 0);
      const balanceDue = Number(deposit.balance_due ?? 0);
      const total = Number(deposit.deduction_total ?? 0);

      const lines = deductions.map((d: any) =>
        `  • ${d.description} [${d.category}]: $${Number(d.amount).toFixed(2)}`,
      ).join('\n');

      const bodyLines: string[] = [
        `Estimado/a ${deposit.first_name} ${deposit.last_name},`,
        '',
        `Le presentamos el estado de cuenta de su depósito de garantía para: ${deposit.property_name} — ${deposit.room_name}`,
        '',
        `Depósito original: $${Number(deposit.amount).toFixed(2)}`,
        '',
        `Deducciones (${deductions.length} ítem${deductions.length !== 1 ? 's' : ''}):`,
        lines || '  (ninguna)',
        `Total deducciones: $${total.toFixed(2)}`,
        '',
        refund > 0
          ? `REEMBOLSO A SU FAVOR: $${refund.toFixed(2)}`
          : balanceDue > 0
            ? `SALDO PENDIENTE A PAGAR: $${balanceDue.toFixed(2)}`
            : 'El depósito fue consumido exactamente por las deducciones. No hay reembolso ni saldo pendiente.',
        '',
        'Para confirmar recibo de este estado de cuenta, ingrese al portal y firme digitalmente.',
      ];

      const emailBody = bodyLines.join('\n');

      // In-app notification
      const { rows: userRows } = await client.query(
        `SELECT u.id, u.email FROM residents r JOIN users u ON u.id = r.user_id WHERE r.id = $1`,
        [deposit.resident_id],
      );
      if (userRows[0]) {
        const { id: userId, email } = userRows[0];
        await client.query(
          `INSERT INTO notifications (company_id, user_id, title, message, type, channel, status, created_at)
           VALUES ($1,$2,$3,$4,'DEPOSIT_STATEMENT','IN_APP','PENDING',now())`,
          [this.tenant.companyId, userId, 'Estado de cuenta de depósito', emailBody.slice(0, 300) + '…'],
        );
        if (email) {
          this.notify.send({ companyId: this.tenant.companyId, userId, title: 'Estado de cuenta de depósito', message: emailBody, email });
        }
      }

      await client.query(
        `UPDATE deposits SET statement_sent_at=now(), status='SETTLED' WHERE id=$1`,
        [depositId],
      );

      return { ...deposit, deductions };
    });
  }

  async acknowledgeDeposit(depositId: string, dto: { full_name: string }) {
    return this.db.withTenantClient(async (client) => {
      const { rows } = await client.query(
        `UPDATE deposits
            SET resident_acknowledged_at=now(),
                resident_acknowledgment_name=$2,
                status='ACKNOWLEDGED'
          WHERE id=$1 AND status IN ('SETTLED','ACKNOWLEDGED')
          RETURNING *`,
        [depositId, dto.full_name.trim()],
      );
      if (!rows[0]) throw new NotFoundException('Deposit not found or not yet in SETTLED state');
      return rows[0];
    });
  }

  async getMyDeposit() {
    return this.db.withTenantReadClient(async (client) => {
      const { rows: depRows } = await client.query(
        `SELECT d.*,
                c.contract_number, p.name AS property_name, ro.name AS room_name,
                u.first_name, u.last_name, u.email
           FROM deposits d
           JOIN contracts c ON c.id = d.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms ro ON ro.id = c.room_id
           JOIN residents res ON res.id = d.resident_id
           JOIN users u ON u.id = res.user_id
          WHERE res.user_id = $1
          ORDER BY d.created_at DESC
          LIMIT 1`,
        [this.tenant.userId],
      );
      if (!depRows[0]) return null;
      const deposit = depRows[0];

      const { rows: deductions } = await client.query(
        `SELECT dd.*, u2.first_name || ' ' || u2.last_name AS created_by_name
           FROM deposit_deductions dd
           LEFT JOIN users u2 ON u2.id = dd.created_by
          WHERE dd.deposit_id = $1
          ORDER BY dd.created_at`,
        [deposit.id],
      );

      return { deposit, deductions };
    });
  }

  async listPenalties(status?: string, limit = 50, offset = 0) {
    return this.db.withTenantReadClient(async (client) => {
      const params: unknown[] = [];
      const clauses: string[] = [];
      params.push(this.tenant.companyId); clauses.push(`pen.company_id=$${params.length}`);
      if (status) { params.push(status); clauses.push(`pen.status=$${params.length}`); }
      const where = `WHERE ${clauses.join(' AND ')}`;
      params.push(Math.min(limit, 200)); const limitIdx = params.length;
      params.push(Math.max(offset, 0)); const offsetIdx = params.length;
      const { rows } = await client.query(
        `SELECT pen.*, c.contract_number, c.property_id, c.room_id,
                p.name AS property_name, r.name AS room_name,
                u.first_name AS resident_first_name, u.last_name AS resident_last_name,
                COUNT(*) OVER() AS total_count
           FROM penalties pen
           JOIN contracts c ON c.id = pen.contract_id
           JOIN properties p ON p.id = c.property_id
           JOIN rooms r ON r.id = c.room_id
           JOIN residents res ON res.id = pen.resident_id
           JOIN users u ON u.id = res.user_id
           ${where}
          ORDER BY pen.created_at DESC
          LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
        params,
      );
      const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
      return { data: rows.map(({ total_count: _tc, ...r }) => r), total };
    });
  }

  async generateMonthlyObligations(dueDate: string, description?: string) {
    return this.db.withTenantClient(async (client) => {
      const { rows: contracts } = await client.query(
        `SELECT c.id, c.monthly_rent, r.name AS room_name
           FROM contracts c
           LEFT JOIN rooms r ON r.id = c.room_id
          WHERE c.company_id=$1 AND c.status IN ('ACTIVE','SIGNED','SENT')`,
        [this.tenant.companyId],
      );
      if (contracts.length === 0) return { created: 0, skipped: 0 };

      let created = 0;
      let skipped = 0;

      for (const c of contracts) {
        // Skip if an obligation already exists for this contract + due_date
        const { rows: existing } = await client.query(
          `SELECT id FROM payment_obligations WHERE company_id=$1 AND contract_id=$2 AND due_date=$3 LIMIT 1`,
          [this.tenant.companyId, c.id, dueDate],
        );
        if (existing[0]) { skipped++; continue; }

        await client.query(
          `INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, description, status)
           VALUES ($1,$2,$3,$4,$5,'PENDING')`,
          [this.tenant.companyId, c.id, dueDate, c.monthly_rent,
           description ?? (c.room_name ? `Renta Hab ${c.room_name} — ${dueDate.slice(0,7)}` : null)],
        );
        created++;
      }

      return { created, skipped, total: contracts.length };
    });
  }

  async updatePayment(paymentId: string, dto: { amount?: number; payment_date?: string; method?: string }) {
    return this.db.withTenantClient(async (client) => {
      const sets: string[] = [];
      const vals: unknown[] = [paymentId, this.tenant.companyId];
      if (dto.amount !== undefined)       { vals.push(dto.amount);       sets.push(`amount=$${vals.length}`); }
      if (dto.payment_date !== undefined) { vals.push(dto.payment_date); sets.push(`payment_date=$${vals.length}`); }
      if (dto.method !== undefined)       { vals.push(dto.method);       sets.push(`method=$${vals.length}`); }
      if (sets.length === 0) throw new Error('Nothing to update');
      const { rows } = await client.query(
        `UPDATE payments SET ${sets.join(',')} WHERE id=$1 AND company_id=$2 RETURNING *`,
        vals,
      );
      if (!rows[0]) throw new NotFoundException('Payment not found');
      return rows[0];
    });
  }

  async updateExpense(expenseId: string, dto: { vendor?: string; amount?: number; category?: string; expense_date?: string }) {
    return this.db.withTenantClient(async (client) => {
      const sets: string[] = [];
      const vals: unknown[] = [expenseId, this.tenant.companyId];
      if (dto.vendor !== undefined)       { vals.push(dto.vendor);       sets.push(`vendor=$${vals.length}`); }
      if (dto.amount !== undefined)       { vals.push(dto.amount);       sets.push(`amount=$${vals.length}`); }
      if (dto.category !== undefined)     { vals.push(dto.category);     sets.push(`category=$${vals.length}`); }
      if (dto.expense_date !== undefined) { vals.push(dto.expense_date); sets.push(`expense_date=$${vals.length}`); }
      if (sets.length === 0) throw new Error('Nothing to update');
      const { rows } = await client.query(
        `UPDATE expenses SET ${sets.join(',')} WHERE id=$1 AND company_id=$2 RETURNING *`,
        vals,
      );
      if (!rows[0]) throw new NotFoundException('Expense not found');
      return rows[0];
    });
  }

  async deletePayment(paymentId: string) {
    return this.db.withTenantClient(async (client) => {
      // Remove linked income record first (FK)
      await client.query(`DELETE FROM incomes WHERE payment_id=$1`, [paymentId]);
      const { rowCount } = await client.query(
        `DELETE FROM payments WHERE id=$1 AND company_id=$2`,
        [paymentId, this.tenant.companyId],
      );
      if (!rowCount) throw new NotFoundException('Payment not found');
      return { ok: true };
    });
  }

  async deleteExpense(expenseId: string) {
    return this.db.withTenantClient(async (client) => {
      const { rowCount } = await client.query(
        `DELETE FROM expenses WHERE id=$1 AND company_id=$2`,
        [expenseId, this.tenant.companyId],
      );
      if (!rowCount) throw new NotFoundException('Expense not found');
      return { ok: true };
    });
  }
}
