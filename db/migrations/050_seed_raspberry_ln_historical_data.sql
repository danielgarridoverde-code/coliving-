-- Migration 050: Load Raspberry Ln historical resident data
-- Date: 2026-07-11
-- Purpose: Ingest 6 residents (5 active, 1 inactive) with complete contract and payment history

BEGIN TRANSACTION;

\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo 'Migration 050: Load Raspberry Ln Historical Data'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'

-- Safety check: ensure company exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM companies WHERE name = 'LoLô Co-Living') THEN
    RAISE EXCEPTION 'Company LoLô Co-Living not found. Migration aborted.';
  END IF;
END $$;

\echo '✓ Safety check passed'

-- STEP 1: Ensure Raspberry Ln property exists
INSERT INTO properties (name, address, city, state, zip, company_id, created_at)
VALUES (
  'Raspberry Ln',
  '116 Raspberry Lane',
  'Smyrna',
  'TN',
  '37167',
  (SELECT id FROM companies WHERE name = 'LoLô Co-Living' LIMIT 1),
  '2025-09-01'::TIMESTAMPTZ
)
ON CONFLICT (address) DO NOTHING;

\echo '✓ Property Raspberry Ln ensured'

-- STEP 2: Create users for residents (if not exist)
INSERT INTO users (email, name, phone, status, role, created_at)
VALUES
  ('leibniz.aguirre@lololiving.local', 'Leibniz Aguirre', '+1-615-001-0001', 'ACTIVE', 'RESIDENT', '2025-10-01'::TIMESTAMPTZ),
  ('rodolfo.rojas@lololiving.local', 'Rodolfo Rojas', '+1-615-002-0001', 'ACTIVE', 'RESIDENT', '2026-01-15'::TIMESTAMPTZ),
  ('liliana.cogollo@lololiving.local', 'Liliana Cogollo', '+1-615-003-0001', 'ACTIVE', 'RESIDENT', '2026-01-01'::TIMESTAMPTZ),
  ('rodmar.rojas@lololiving.local', 'Rodmar Rojas', '+1-615-004-0001', 'ACTIVE', 'RESIDENT', '2026-04-01'::TIMESTAMPTZ),
  ('joseb.auza@lololiving.local', 'José B. Auza', '+1-615-005-0001', 'ACTIVE', 'RESIDENT', '2026-04-01'::TIMESTAMPTZ),
  ('katheri.aponte@lololiving.local', 'Katheri Aponte', '+1-615-006-0001', 'INACTIVE', 'RESIDENT', '2026-03-07'::TIMESTAMPTZ)
ON CONFLICT (email) DO NOTHING;

\echo '✓ Resident users created'

-- STEP 3: Create residents linked to users
INSERT INTO residents (company_id, user_id, status, created_at)
SELECT
  (SELECT id FROM companies WHERE name = 'LoLô Co-Living'),
  u.id,
  CASE WHEN u.email = 'katheri.aponte@lololiving.local' THEN 'INACTIVE' ELSE 'ACTIVE' END,
  u.created_at
FROM users u
WHERE u.email IN (
  'leibniz.aguirre@lololiving.local', 'rodolfo.rojas@lololiving.local', 'liliana.cogollo@lololiving.local',
  'rodmar.rojas@lololiving.local', 'joseb.auza@lololiving.local', 'katheri.aponte@lololiving.local'
)
AND NOT EXISTS (SELECT 1 FROM residents r WHERE r.user_id = u.id)
ON CONFLICT DO NOTHING;

\echo '✓ Residents created and linked to users'

-- STEP 4: Create contracts
WITH contracts_data AS (
  SELECT
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living') as company_id,
    u.id as user_id,
    r.id as resident_id,
    (SELECT id FROM properties WHERE address = '116 Raspberry Lane') as property_id,
    data.*
  FROM (
    VALUES
      ('Leibniz Aguirre', 'A', 1, '2025-10-01'::DATE, '2025-12-31'::DATE, 900.00, 900.00),
      ('Leibniz Aguirre', 'A', 2, '2026-01-01'::DATE, '2026-03-31'::DATE, 900.00, 900.00),
      ('Leibniz Aguirre', 'A', 3, '2026-04-01'::DATE, '2026-09-30'::DATE, 900.00, 900.00),
      ('Rodolfo Rojas', 'B', 4, '2026-01-15'::DATE, '2026-04-14'::DATE, 760.00, 760.00),
      ('Rodolfo Rojas', 'B', 5, '2026-04-15'::DATE, '2026-10-14'::DATE, 760.00, 760.00),
      ('Liliana Cogollo', 'D', 6, '2026-01-01'::DATE, '2026-03-31'::DATE, 760.00, 760.00),
      ('Liliana Cogollo', 'D', 7, '2026-04-01'::DATE, '2026-09-30'::DATE, 760.00, 760.00),
      ('Rodmar Rojas', 'E', 8, '2026-04-01'::DATE, '2026-09-30'::DATE, 760.00, 570.00),
      ('José B. Auza', 'F', 9, '2026-04-01'::DATE, '2027-03-31'::DATE, 900.00, 0.00),
      ('Katheri Aponte', 'C', 10, '2026-03-07'::DATE, '2026-06-06'::DATE, 760.00, 0.00),
      ('Katheri Aponte', 'C', 11, '2026-06-07'::DATE, '2026-07-05'::DATE, 760.00, 0.00)
  ) AS data (resident_name, room_num, seq, start_date, end_date, rent, deposit)
  JOIN users u ON u.name = data.resident_name
  JOIN residents r ON r.user_id = u.id
)
INSERT INTO contracts (
  company_id, contract_number, resident_id, room_id, property_id,
  start_date, end_date, monthly_rent, deposit_amount, status, created_at
)
SELECT
  cd.company_id,
  'RBN-' || substring(cd.resident_name, 1, 3) || '-' || cd.start_date,
  cd.resident_id,
  (SELECT id FROM rooms WHERE property_id = cd.property_id AND room_number = cd.room_num LIMIT 1),
  cd.property_id,
  cd.start_date,
  cd.end_date,
  cd.rent,
  cd.deposit,
  CASE WHEN cd.end_date < CURRENT_DATE THEN 'COMPLETED' ELSE 'ACTIVE' END,
  cd.start_date
FROM contracts_data cd
WHERE NOT EXISTS (
  SELECT 1 FROM contracts c
  WHERE c.resident_id = cd.resident_id AND c.start_date = cd.start_date
)
ON CONFLICT (company_id, contract_number) DO NOTHING;

\echo '✓ Contracts created'

-- STEP 5: Create payment obligations for active contracts
WITH obligations_data AS (
  SELECT
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living') as company_id,
    c.id as contract_id,
    (c.start_date + (m.month_offset || ' months')::INTERVAL)::DATE as due_date,
    c.monthly_rent as amount_due
  FROM contracts c
  CROSS JOIN (
    SELECT generate_series(0, 11) as month_offset
  ) m
  WHERE c.status = 'ACTIVE'
    AND (c.start_date + (m.month_offset || ' months')::INTERVAL)::DATE <= CURRENT_DATE
)
INSERT INTO payment_obligations (company_id, contract_id, due_date, amount_due, amount_paid, status)
SELECT
  od.company_id,
  od.contract_id,
  od.due_date,
  od.amount_due,
  od.amount_due,  -- Mark as fully paid
  'PAID'::obligation_status
FROM obligations_data od
WHERE NOT EXISTS (
  SELECT 1 FROM payment_obligations po
  WHERE po.contract_id = od.contract_id AND po.due_date = od.due_date
)
ON CONFLICT DO NOTHING;

\echo '✓ Payment obligations created'

-- STEP 6: Create payment records (historical payments)
WITH payments_data AS (
  SELECT
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living') as company_id,
    r.id as resident_id,
    c.id as contract_id,
    (po.id) as obligation_id,
    po.amount_due as amount,
    po.due_date as payment_date,
    data.*
  FROM (
    VALUES
      -- Leibniz (9 payments)
      ('Leibniz Aguirre', '2025-10-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2025-11-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2025-12-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2026-01-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2026-02-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2026-03-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2026-04-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2026-05-01'::DATE, 900.00),
      ('Leibniz Aguirre', '2026-06-01'::DATE, 900.00),
      -- Rodolfo (6 payments)
      ('Rodolfo Rojas', '2026-01-15'::DATE, 760.00),
      ('Rodolfo Rojas', '2026-02-15'::DATE, 760.00),
      ('Rodolfo Rojas', '2026-03-15'::DATE, 760.00),
      ('Rodolfo Rojas', '2026-04-15'::DATE, 760.00),
      ('Rodolfo Rojas', '2026-05-15'::DATE, 760.00),
      ('Rodolfo Rojas', '2026-06-15'::DATE, 760.00),
      -- Liliana (7 payments)
      ('Liliana Cogollo', '2026-01-01'::DATE, 760.00),
      ('Liliana Cogollo', '2026-02-01'::DATE, 760.00),
      ('Liliana Cogollo', '2026-03-01'::DATE, 760.00),
      ('Liliana Cogollo', '2026-04-01'::DATE, 760.00),
      ('Liliana Cogollo', '2026-05-01'::DATE, 760.00),
      ('Liliana Cogollo', '2026-06-01'::DATE, 760.00),
      ('Liliana Cogollo', '2026-07-01'::DATE, 760.00),
      -- Rodmar (4 payments)
      ('Rodmar Rojas', '2026-04-01'::DATE, 760.00),
      ('Rodmar Rojas', '2026-05-01'::DATE, 760.00),
      ('Rodmar Rojas', '2026-06-01'::DATE, 760.00),
      ('Rodmar Rojas', '2026-07-01'::DATE, 760.00),
      -- José B. (4 payments)
      ('José B. Auza', '2026-04-01'::DATE, 900.00),
      ('José B. Auza', '2026-05-01'::DATE, 900.00),
      ('José B. Auza', '2026-06-01'::DATE, 900.00),
      ('José B. Auza', '2026-07-01'::DATE, 900.00),
      -- Katheri (4 payments before departure)
      ('Katheri Aponte', '2026-03-07'::DATE, 760.00),
      ('Katheri Aponte', '2026-04-07'::DATE, 760.00),
      ('Katheri Aponte', '2026-05-07'::DATE, 760.00),
      ('Katheri Aponte', '2026-06-07'::DATE, 760.00)
  ) AS data (resident_name, payment_date, amount)
  JOIN users u ON u.name = data.resident_name
  JOIN residents r ON r.user_id = u.id
  LEFT JOIN contracts c ON c.resident_id = r.id
    AND c.start_date <= data.payment_date
    AND c.end_date >= data.payment_date
  LEFT JOIN payment_obligations po ON po.contract_id = c.id
    AND po.due_date = data.payment_date
)
INSERT INTO payments (company_id, obligation_id, contract_id, resident_id, amount, payment_date, method, status, created_at)
SELECT
  pd.company_id,
  pd.obligation_id,
  pd.contract_id,
  pd.resident_id,
  pd.amount,
  pd.payment_date,
  'TRANSFER'::payment_method,
  'CONFIRMED',
  pd.payment_date
FROM payments_data pd
WHERE pd.contract_id IS NOT NULL
AND NOT EXISTS (
  SELECT 1 FROM payments p
  WHERE p.contract_id = pd.contract_id AND p.payment_date = pd.payment_date
)
ON CONFLICT DO NOTHING;

\echo '✓ Payments recorded'

-- Final verification
SELECT
  'Raspberry Ln Load Complete' as status,
  (SELECT COUNT(*) FROM residents WHERE status = 'ACTIVE' AND user_id IN (SELECT id FROM users WHERE email LIKE '%lololiving.local%')) as active_residents,
  (SELECT COUNT(*) FROM contracts WHERE property_id = (SELECT id FROM properties WHERE address = '116 Raspberry Lane')) as total_contracts,
  (SELECT COUNT(*) FROM payments WHERE contract_id IN (SELECT id FROM contracts WHERE property_id = (SELECT id FROM properties WHERE address = '116 Raspberry Lane'))) as total_payments;

\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'
\echo '✅ Migration 050 Complete: Raspberry Ln data loaded'
\echo '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'

COMMIT;
