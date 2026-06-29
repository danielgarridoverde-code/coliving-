-- Migration 029: Eviction notice flow + deposit settlement with deductions + digital signature

-- ─── 1. Extend enums ──────────────────────────────────────────────────────────
ALTER TYPE contract_status ADD VALUE IF NOT EXISTS 'SUSPENDED';
ALTER TYPE contract_status ADD VALUE IF NOT EXISTS 'EVICTION_NOTICE';
ALTER TYPE deposit_status  ADD VALUE IF NOT EXISTS 'SETTLED';
ALTER TYPE deposit_status  ADD VALUE IF NOT EXISTS 'ACKNOWLEDGED';

-- ─── 2. Contracts: eviction tracking + notice period ─────────────────────────
ALTER TABLE contracts
  ADD COLUMN IF NOT EXISTS notice_period_days      INT  NOT NULL DEFAULT 30,
  ADD COLUMN IF NOT EXISTS eviction_date           DATE,
  ADD COLUMN IF NOT EXISTS eviction_notice_sent_at TIMESTAMPTZ;

-- ─── 3. Deposit deductions (line-item breakdown of what was charged) ──────────
CREATE TABLE IF NOT EXISTS deposit_deductions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   UUID NOT NULL REFERENCES companies(id),
  deposit_id   UUID NOT NULL REFERENCES deposits(id) ON DELETE CASCADE,
  description  TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'REPAIR'
                 CHECK (category IN ('REPAIR','CLEANING','DAMAGE','UNPAID_RENT','OTHER')),
  amount       NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  created_by   UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_deposit_deductions_deposit ON deposit_deductions(deposit_id);
ALTER TABLE deposit_deductions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON deposit_deductions
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);
GRANT SELECT, INSERT, UPDATE, DELETE ON deposit_deductions TO coliving;
GRANT SELECT, INSERT, UPDATE, DELETE ON deposit_deductions TO system_worker;

-- ─── 4. Enhance deposits ──────────────────────────────────────────────────────
ALTER TABLE deposits
  ADD COLUMN IF NOT EXISTS deduction_total              NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS statement_sent_at            TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS resident_acknowledged_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS resident_acknowledgment_name TEXT,
  ADD COLUMN IF NOT EXISTS notes                        TEXT;

-- Computed columns (refund / balance_due derived from deduction_total)
-- PostgreSQL GENERATED ALWAYS requires immutable expressions — arithmetic qualifies.
ALTER TABLE deposits
  ADD COLUMN IF NOT EXISTS refund_amount NUMERIC(10,2)
    GENERATED ALWAYS AS (GREATEST(0, amount - deduction_total)) STORED;

ALTER TABLE deposits
  ADD COLUMN IF NOT EXISTS balance_due NUMERIC(10,2)
    GENERATED ALWAYS AS (GREATEST(0, deduction_total - amount)) STORED;
