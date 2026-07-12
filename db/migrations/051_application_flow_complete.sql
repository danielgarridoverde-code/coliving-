-- ══════════════════════════════════════════════════════════════════
-- Migration 051: Application Flow — complete scenario matrix
-- Adds: cancel tokens for bookings, no-show tracking, waitlist recontact
-- ══════════════════════════════════════════════════════════════════

-- 1. Cancellation token + lifecycle timestamps on bookings
ALTER TABLE slot_bookings
  ADD COLUMN IF NOT EXISTS cancel_token UUID NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS no_show_at   TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS uq_slot_bookings_cancel_token
  ON slot_bookings(cancel_token);

-- 2. No-show counter + waitlist recontact tracking on prospects
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS no_show_count        INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS waitlist_notified_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_prospects_waitlist_recontact
  ON prospects(company_id, status, score)
  WHERE status = 'WAITLIST' AND deleted_at IS NULL;
