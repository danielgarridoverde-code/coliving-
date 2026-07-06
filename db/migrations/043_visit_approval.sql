-- Migration 043: visit approval flow
ALTER TABLE resident_visits
  ADD COLUMN IF NOT EXISTS approved_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejected_at        TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rejected_reason    TEXT,
  ADD COLUMN IF NOT EXISTS scheduled_end_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reminder_sent_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS resident_email     TEXT,
  ADD COLUMN IF NOT EXISTS resident_phone     TEXT;

-- Change existing REGISTERED → PENDING_APPROVAL for new flow
UPDATE resident_visits SET status='PENDING_APPROVAL' WHERE status='REGISTERED';
