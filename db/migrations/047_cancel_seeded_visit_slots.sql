-- Migration 047: Cancel auto-seeded visit slots from migration 042
-- Those slots were generated automatically and do not reflect admin-managed availability.
-- Only cancels AVAILABLE slots with no bookings; preserves any that were actually booked.

UPDATE visit_slots
SET status = 'CANCELLED'
WHERE notes = 'Visita guiada por la propiedad'
  AND status = 'AVAILABLE'
  AND id NOT IN (
    SELECT slot_id FROM slot_bookings WHERE slot_id IS NOT NULL
  );
