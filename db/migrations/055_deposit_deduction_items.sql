-- ══════════════════════════════════════════════════════════════════
-- Migration 055: Itemized deposit deductions (for the move-out refund receipt)
--
-- When a resident leaves, the admin builds a refund receipt listing each
-- retention line (pintura, reparación, limpieza…) with its own amount and
-- description. The sum is the deduction_total; the rest is refunded.
-- ══════════════════════════════════════════════════════════════════

ALTER TABLE deposits
  ADD COLUMN IF NOT EXISTS deduction_items JSONB NOT NULL DEFAULT '[]',  -- [{ description, amount }]
  ADD COLUMN IF NOT EXISTS settled_at      TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS settled_by      UUID REFERENCES users(id);
