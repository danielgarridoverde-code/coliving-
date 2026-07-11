-- Migration 042: Seed initial visit slots for LoLô Co-Living
-- Inserts 10 available visit slots over the next 3 weeks (Sat/Sun, various times)

DO $$
DECLARE
  v_company_id UUID;
BEGIN
  SELECT id INTO v_company_id FROM companies ORDER BY created_at ASC LIMIT 1;

  IF v_company_id IS NULL THEN
    RAISE NOTICE 'No company found, skipping visit slot seed';
    RETURN;
  END IF;

  -- Delete past or cancelled slots that have no bookings
  DELETE FROM visit_slots
    WHERE company_id = v_company_id
      AND (slot_datetime < now() OR status = 'CANCELLED')
      AND id NOT IN (SELECT slot_id FROM slot_bookings WHERE slot_id IS NOT NULL);

  -- Insert slots for the next 3 weeks (weekdays + weekends, multiple times per day)
  INSERT INTO visit_slots (company_id, slot_datetime, duration_min, notes, status)
  SELECT
    v_company_id,
    slot_dt,
    40,
    'Visita guiada por la propiedad',
    'AVAILABLE'
  FROM (
    VALUES
      -- Week 1
      (now() + INTERVAL '2 days' + INTERVAL '10 hours'),
      (now() + INTERVAL '2 days' + INTERVAL '14 hours'),
      (now() + INTERVAL '3 days' + INTERVAL '10 hours'),
      (now() + INTERVAL '3 days' + INTERVAL '14 hours'),
      (now() + INTERVAL '3 days' + INTERVAL '18 hours'),
      -- Week 2
      (now() + INTERVAL '9 days' + INTERVAL '10 hours'),
      (now() + INTERVAL '9 days' + INTERVAL '14 hours'),
      (now() + INTERVAL '10 days' + INTERVAL '10 hours'),
      (now() + INTERVAL '10 days' + INTERVAL '14 hours'),
      (now() + INTERVAL '10 days' + INTERVAL '18 hours'),
      -- Week 3
      (now() + INTERVAL '16 days' + INTERVAL '10 hours'),
      (now() + INTERVAL '16 days' + INTERVAL '14 hours'),
      (now() + INTERVAL '17 days' + INTERVAL '10 hours'),
      (now() + INTERVAL '17 days' + INTERVAL '14 hours'),
      (now() + INTERVAL '17 days' + INTERVAL '18 hours')
  ) AS t(slot_dt)
  ON CONFLICT DO NOTHING;

  RAISE NOTICE 'Inserted visit slots for company %', v_company_id;
END;
$$;
