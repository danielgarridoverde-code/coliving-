-- ══════════════════════════════════════════════════════════════════
-- Migration 039: Applicant System v2
-- Adds: children/occupancy/score fixes + visit_slots + slot_bookings
-- ══════════════════════════════════════════════════════════════════

-- 1. Extend prospects table with missing screening fields
ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS children          BOOLEAN     NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS occupancy_type    TEXT        NOT NULL DEFAULT 'SINGLE', -- SINGLE | COUPLE
  ADD COLUMN IF NOT EXISTS partner_name      TEXT,
  ADD COLUMN IF NOT EXISTS partner_employer  TEXT,
  ADD COLUMN IF NOT EXISTS income_type       TEXT,       -- EMPLOYED | SELF_EMPLOYED | OTHER
  ADD COLUMN IF NOT EXISTS visit_arrival_time TEXT,      -- EVENING_REGULAR | DAYTIME | VARIES
  ADD COLUMN IF NOT EXISTS auto_discard      BOOLEAN     NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS discard_reason    TEXT,       -- CHILDREN | PETS | SMOKER | LOW_INCOME
  ADD COLUMN IF NOT EXISTS score_breakdown   JSONB       DEFAULT '{}';

-- 2. Visit availability slots (admin creates manually)
CREATE TABLE IF NOT EXISTS visit_slots (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID        NOT NULL REFERENCES companies(id),
  room_id         UUID        REFERENCES rooms(id),
  slot_datetime   TIMESTAMPTZ NOT NULL,
  duration_min    INT         NOT NULL DEFAULT 30,
  max_bookings    INT         NOT NULL DEFAULT 1,
  bookings_count  INT         NOT NULL DEFAULT 0,
  notes           TEXT,
  status          TEXT        NOT NULL DEFAULT 'AVAILABLE',
  -- AVAILABLE | BOOKED | BLOCKED | CANCELLED
  created_by      UUID        REFERENCES users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (company_id, room_id, slot_datetime)
);
CREATE INDEX IF NOT EXISTS idx_visit_slots_company_status
  ON visit_slots(company_id, status, slot_datetime);

-- 3. Slot bookings (qualified prospect picks a slot)
CREATE TABLE IF NOT EXISTS slot_bookings (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_id      UUID        NOT NULL REFERENCES visit_slots(id),
  prospect_id  UUID        NOT NULL REFERENCES prospects(id),
  status       TEXT        NOT NULL DEFAULT 'CONFIRMED',
  -- CONFIRMED | CANCELLED | COMPLETED | NO_SHOW
  notes        TEXT,
  confirmed_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (slot_id, prospect_id)
);
CREATE INDEX IF NOT EXISTS idx_slot_bookings_prospect
  ON slot_bookings(prospect_id);

-- 4. Trigger: keep bookings_count in sync
CREATE OR REPLACE FUNCTION sync_slot_booking_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE visit_slots
     SET bookings_count = (
           SELECT COUNT(*) FROM slot_bookings
            WHERE slot_id = COALESCE(NEW.slot_id, OLD.slot_id)
              AND status = 'CONFIRMED'
         ),
         status = CASE
           WHEN (SELECT COUNT(*) FROM slot_bookings
                  WHERE slot_id = COALESCE(NEW.slot_id, OLD.slot_id)
                    AND status = 'CONFIRMED') >= max_bookings
           THEN 'BOOKED'
           ELSE 'AVAILABLE'
         END
   WHERE id = COALESCE(NEW.slot_id, OLD.slot_id);
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_slot_count ON slot_bookings;
CREATE TRIGGER trg_sync_slot_count
  AFTER INSERT OR UPDATE OR DELETE ON slot_bookings
  FOR EACH ROW EXECUTE FUNCTION sync_slot_booking_count();
