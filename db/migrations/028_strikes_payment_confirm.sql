-- Migration 028: Strikes system, warning enhancements, payment confirmation flow,
--               notification partitions.

-- ─── 1. Enhance warnings table ────────────────────────────────────────────────
ALTER TABLE warnings
  ADD COLUMN IF NOT EXISTS company_id   UUID REFERENCES companies(id),
  ADD COLUMN IF NOT EXISTS issued_by    UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS expires_at   TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '20 days'),
  ADD COLUMN IF NOT EXISTS notified_at  TIMESTAMPTZ;

-- Back-fill company_id for existing rows via resident → user join
UPDATE warnings w
SET company_id = (
  SELECT res.company_id FROM residents res WHERE res.id = w.resident_id LIMIT 1
)
WHERE w.company_id IS NULL;

-- RLS (warnings previously had no RLS)
ALTER TABLE warnings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON warnings;
CREATE POLICY tenant_isolation ON warnings
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);

GRANT SELECT, INSERT, UPDATE ON warnings TO coliving;
GRANT SELECT, INSERT, UPDATE ON warnings TO system_worker;

-- ─── 2. Strikes table ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS strikes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id),
  resident_id   UUID NOT NULL REFERENCES residents(id),
  contract_id   UUID REFERENCES contracts(id),
  reason        TEXT NOT NULL,
  rule_id       UUID REFERENCES rules(id),
  issued_by     UUID NOT NULL REFERENCES users(id),
  notified_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_strikes_resident ON strikes(company_id, resident_id, created_at DESC);

ALTER TABLE strikes ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON strikes
  USING (company_id = current_setting('app.company_id', TRUE)::uuid);
GRANT SELECT, INSERT ON strikes TO coliving;
GRANT SELECT, INSERT ON strikes TO system_worker;

-- ─── 3. Enhance payments table ────────────────────────────────────────────────
ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS confirmed_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS confirmed_by    UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS receipt_sent_at TIMESTAMPTZ;

-- Change default status to PENDING so new payments start unconfirmed
ALTER TABLE payments ALTER COLUMN status SET DEFAULT 'PENDING';

-- ─── 4. Notification partitions (2026-08 … 2027-06) ──────────────────────────
DO $$
DECLARE
  y INT; m INT; start_dt TIMESTAMPTZ; end_dt TIMESTAMPTZ; tname TEXT;
BEGIN
  FOR y IN 2026..2027 LOOP
    FOR m IN 1..12 LOOP
      CONTINUE WHEN y = 2026 AND m < 8;   -- already have 06 and 07
      CONTINUE WHEN y = 2027 AND m > 6;
      start_dt := make_timestamptz(y, m, 1, 0, 0, 0, 'UTC');
      end_dt   := start_dt + INTERVAL '1 month';
      tname    := format('notifications_%s_%s', y, lpad(m::TEXT, 2, '0'));
      IF NOT EXISTS (SELECT 1 FROM pg_class WHERE relname = tname) THEN
        EXECUTE format(
          'CREATE TABLE %I PARTITION OF notifications FOR VALUES FROM (%L) TO (%L)',
          tname, start_dt, end_dt
        );
      END IF;
    END LOOP;
  END LOOP;
END $$;
