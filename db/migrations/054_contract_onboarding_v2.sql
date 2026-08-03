-- ══════════════════════════════════════════════════════════════════
-- Migration 054: Formal contract engine + closed onboarding loop
--
-- Editable contract template per company (12-page co-living license),
-- filled from two sources: admin offer (room, duration, deposit split,
-- areas, inventory checklists) + resident data (name, address, ID).
-- Flow: resident submits → contract generated → admin reviews/edits/approves
-- → resident e-signs with email OTP → resident auto-created + contract stored.
-- Dates are computed from unit+quantity+start (admin never types an end date).
-- ══════════════════════════════════════════════════════════════════

-- 1. Editable contract template (one per company)
CREATE TABLE IF NOT EXISTS contract_templates (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID        NOT NULL REFERENCES companies(id),
  name       TEXT        NOT NULL DEFAULT 'Contrato de co-living',
  body       TEXT        NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id)
);

-- 2. Offer fields the ADMIN sets (negotiated)
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS offer_room_letter        TEXT,        -- "C" → Habitación C / Despensa C / Nevera C
  ADD COLUMN IF NOT EXISTS offer_duration_unit      TEXT DEFAULT 'MONTHS',  -- DAYS | MONTHS | YEARS
  ADD COLUMN IF NOT EXISTS offer_duration_qty       INT  DEFAULT 6,
  ADD COLUMN IF NOT EXISTS offer_start_date         DATE,
  ADD COLUMN IF NOT EXISTS offer_end_date           DATE,        -- computed from start + duration
  ADD COLUMN IF NOT EXISTS offer_payment_window     TEXT,        -- e.g. "28 al 30"
  ADD COLUMN IF NOT EXISTS offer_deposit_reserva    NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS offer_deposit_saldo      NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS offer_areas              JSONB DEFAULT '[]',   -- ["Cocina","Lavandería",...]
  ADD COLUMN IF NOT EXISTS offer_room_inventory     JSONB DEFAULT '[]',   -- [{item,checked,qty}]
  ADD COLUMN IF NOT EXISTS offer_kitchen_inventory  JSONB DEFAULT '[]';

-- 3. Resident document fields (feed the contract identity block)
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS legal_address TEXT,
  ADD COLUMN IF NOT EXISTS id_type       TEXT,   -- e.g. "Temporary Driver License – TN"
  ADD COLUMN IF NOT EXISTS id_iss_date   DATE,
  ADD COLUMN IF NOT EXISTS id_exp_date   DATE;

-- 4. Contract lifecycle + email OTP verification
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS contract_html             TEXT,   -- generated (merged) contract
  ADD COLUMN IF NOT EXISTS contract_status           TEXT,   -- PENDING_REVIEW | APPROVED | SIGNED
  ADD COLUMN IF NOT EXISTS contract_reviewed_at      TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS onboarding_otp            TEXT,
  ADD COLUMN IF NOT EXISTS onboarding_otp_expires    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS onboarding_email_verified BOOLEAN NOT NULL DEFAULT false;
