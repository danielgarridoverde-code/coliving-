-- ══════════════════════════════════════════════════════════════════
-- Migration 052: Move-in offer + prospect self-service onboarding
--
-- After a prospect is APPROVED, the admin builds a "move-in offer" (room,
-- rent, payment day, deposit terms, and a set of pre-selected move-in
-- date/time slots). The prospect receives an email with a tokenized link
-- to a self-service onboarding page where they VIEW the offer (read-only),
-- fill their personal data, and pick one move-in slot. The admin then does
-- the final administrative conversion to resident (NOT automatic).
--
-- Reuses existing prospect columns: dob (birthday), vehicle + plate (car),
-- desired_move_in. Everything below is additive and idempotent.
-- ══════════════════════════════════════════════════════════════════

-- 1. Move-in offer (admin sets) + onboarding lifecycle on prospects
ALTER TABLE prospects
  -- approval + onboarding link
  ADD COLUMN IF NOT EXISTS approved_at             TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS onboarding_token        UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS onboarding_submitted_at TIMESTAMPTZ,
  -- the offer (admin sets, prospect views read-only)
  ADD COLUMN IF NOT EXISTS offer_room_id           UUID REFERENCES rooms(id),
  ADD COLUMN IF NOT EXISTS offer_rent              NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS offer_payment_day       INT,       -- día del mes (1-31)
  ADD COLUMN IF NOT EXISTS offer_deposit           NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS offer_deposit_method    TEXT DEFAULT 'AT_MOVEIN_CASH_OR_TRANSFER',
  ADD COLUMN IF NOT EXISTS offer_notes             TEXT,
  -- move-in choice (prospect picks one slot → its datetime lands here)
  ADD COLUMN IF NOT EXISTS move_in_slot_id         UUID,
  ADD COLUMN IF NOT EXISTS move_in_datetime        TIMESTAMPTZ,
  -- personal data collected during onboarding (prospect fills)
  ADD COLUMN IF NOT EXISTS onboarding_pin          TEXT,      -- portal access PIN (hashed at conversion)
  ADD COLUMN IF NOT EXISTS photo_url               TEXT,
  ADD COLUMN IF NOT EXISTS id_document_url         TEXT,
  ADD COLUMN IF NOT EXISTS vehicle_color           TEXT,      -- complements existing vehicle + plate
  ADD COLUMN IF NOT EXISTS emergency_name          TEXT,
  ADD COLUMN IF NOT EXISTS emergency_phone         TEXT;

-- Backfill onboarding_token for any existing rows, then enforce uniqueness.
UPDATE prospects SET onboarding_token = gen_random_uuid() WHERE onboarding_token IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_prospects_onboarding_token
  ON prospects(onboarding_token);

-- 2. Move-in slots — admin pre-selects date/times PER approved prospect.
--    Prospect picks one; the others become moot. Mirrors visit_slots.
CREATE TABLE IF NOT EXISTS move_in_slots (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID        NOT NULL REFERENCES companies(id),
  prospect_id   UUID        NOT NULL REFERENCES prospects(id),
  slot_datetime TIMESTAMPTZ NOT NULL,   -- stored UTC, rendered in America/Chicago (hora Central)
  status        TEXT        NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE | CHOSEN | CANCELLED
  created_by    UUID        REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (prospect_id, slot_datetime)
);
CREATE INDEX IF NOT EXISTS idx_move_in_slots_prospect
  ON move_in_slots(prospect_id, status);
