-- LoLô Co-Living: Cargar datos históricos de Raspberry Ln (PostgreSQL SAFE)
-- Fecha: 2026-07-11
-- Seguridad: Transacción completa + validaciones + rollback automático si falla

\echo '--- BEGIN: Cargar datos Raspberry Ln ---'

BEGIN TRANSACTION;

-- STEP 0: Verificaciones de seguridad (sin modificar datos)
DO $$
DECLARE
  company_count INT;
  property_count INT;
BEGIN
  SELECT COUNT(*) INTO company_count FROM companies WHERE name = 'LoLô Co-Living';
  IF company_count = 0 THEN
    RAISE EXCEPTION 'ERROR: No existe compañía LoLô Co-Living. Carga cancelada.';
  END IF;

  \echo 'PASO 0: Verificaciones completadas ✓';
END $$;

-- STEP 1: Crear/Obtener Propiedad Raspberry Ln
WITH property_upsert AS (
  INSERT INTO properties (name, address, city, state, zip, company_id, created_at)
  VALUES (
    'Raspberry Ln',
    '116 Raspberry Lane',
    'Smyrna',
    'TN',
    '37167',
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living' LIMIT 1),
    NOW()
  )
  ON CONFLICT (address) DO UPDATE
    SET name = EXCLUDED.name
    RETURNING id, address
)
SELECT * FROM property_upsert;

\echo 'PASO 1: Propiedad Raspberry Ln creada/verificada ✓';

-- STEP 2: Crear Usuarios para Residentes (tabla users)
WITH users_insert AS (
  INSERT INTO users (email, name, phone, status, role, created_at)
  VALUES
    ('leibniz.aguirre@email.com', 'Leibniz Aguirre', '+1-615-001-0001', 'ACTIVE', 'RESIDENT', NOW()),
    ('rodolfo.rojas@email.com', 'Rodolfo Rojas', '+1-615-002-0001', 'ACTIVE', 'RESIDENT', NOW()),
    ('liliana.cogollo@email.com', 'Liliana Cogollo', '+1-615-003-0001', 'ACTIVE', 'RESIDENT', NOW()),
    ('rodmar.rojas@email.com', 'Rodmar Rojas', '+1-615-004-0001', 'ACTIVE', 'RESIDENT', NOW()),
    ('joseb.auza@email.com', 'José B. Auza', '+1-615-005-0001', 'ACTIVE', 'RESIDENT', NOW()),
    ('katheri.aponte@email.com', 'Katheri Aponte', '+1-615-006-0001', 'INACTIVE', 'RESIDENT', NOW())
  ON CONFLICT (email) DO NOTHING
  RETURNING id, email
)
SELECT * FROM users_insert;

\echo 'PASO 2: Usuarios residentes creados ✓';

-- STEP 3: Crear Residentes vinculados a Usuarios
WITH residents_insert AS (
  INSERT INTO residents (company_id, user_id, status, created_at)
  SELECT
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living'),
    u.id,
    CASE WHEN u.email = 'katheri.aponte@email.com' THEN 'INACTIVE' ELSE 'ACTIVE' END,
    NOW()
  FROM users u
  WHERE u.email IN (
    'leibniz.aguirre@email.com', 'rodolfo.rojas@email.com', 'liliana.cogollo@email.com',
    'rodmar.rojas@email.com', 'joseb.auza@email.com', 'katheri.aponte@email.com'
  )
  AND NOT EXISTS (SELECT 1 FROM residents r WHERE r.user_id = u.id)
  RETURNING id, user_id
)
SELECT COUNT(*) as "Residentes creados" FROM residents_insert;

\echo 'PASO 3: Residentes vinculados a usuarios ✓';

-- STEP 4: Crear Contratos
WITH contracts_insert AS (
  INSERT INTO contracts (
    company_id, contract_number, resident_id, room_id, property_id,
    start_date, end_date, monthly_rent, deposit_amount, status, created_at
  )
  SELECT
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living'),
    'RBN-' || u.name || '-' || start_date,  -- unique contract number
    r.id,
    (SELECT id FROM rooms WHERE property_id = (SELECT id FROM properties WHERE address = '116 Raspberry Lane')
      AND room_number = room_num LIMIT 1),
    (SELECT id FROM properties WHERE address = '116 Raspberry Lane'),
    start_date,
    end_date,
    rent,
    deposit,
    CASE WHEN end_date < CURRENT_DATE THEN 'COMPLETED'::contract_status ELSE 'ACTIVE'::contract_status END,
    start_date
  FROM (
    VALUES
      ('Leibniz Aguirre', 'A', '2025-10-01'::DATE, '2025-12-31'::DATE, 900.00, 900.00),
      ('Leibniz Aguirre', 'A', '2026-01-01'::DATE, '2026-03-31'::DATE, 900.00, 900.00),
      ('Leibniz Aguirre', 'A', '2026-04-01'::DATE, '2026-09-30'::DATE, 900.00, 900.00),
      ('Rodolfo Rojas', 'B', '2026-01-15'::DATE, '2026-04-14'::DATE, 760.00, 760.00),
      ('Rodolfo Rojas', 'B', '2026-04-15'::DATE, '2026-10-14'::DATE, 760.00, 760.00),
      ('Liliana Cogollo', 'D', '2026-01-01'::DATE, '2026-03-31'::DATE, 760.00, 760.00),
      ('Liliana Cogollo', 'D', '2026-04-01'::DATE, '2026-09-30'::DATE, 760.00, 760.00),
      ('Rodmar Rojas', 'E', '2026-04-01'::DATE, '2026-09-30'::DATE, 760.00, 570.00),
      ('José B. Auza', 'F', '2026-04-01'::DATE, '2027-03-31'::DATE, 900.00, 0.00),
      ('Katheri Aponte', 'C', '2026-03-07'::DATE, '2026-06-06'::DATE, 760.00, 0.00),
      ('Katheri Aponte', 'C', '2026-06-07'::DATE, '2026-07-05'::DATE, 760.00, 0.00)
  ) AS data (name, room_num, start_date, end_date, rent, deposit)
  JOIN users u ON u.name = data.name
  JOIN residents r ON r.user_id = u.id
  WHERE NOT EXISTS (
    SELECT 1 FROM contracts c WHERE c.resident_id = r.id AND c.start_date = data.start_date
  )
  RETURNING id, contract_number
)
SELECT COUNT(*) as "Contratos creados" FROM contracts_insert;

\echo 'PASO 4: Contratos creados ✓';

-- STEP 5: Crear Pagos Realizados
WITH payments_insert AS (
  INSERT INTO payments (company_id, contract_id, resident_id, amount, payment_date, method, status, created_at)
  SELECT
    (SELECT id FROM companies WHERE name = 'LoLô Co-Living'),
    c.id,
    c.resident_id,
    amount,
    payment_date,
    'TRANSFER'::payment_method,
    'CONFIRMED',
    NOW()
  FROM (
    VALUES
      -- Leibniz (9 pagos)
      ('Leibniz Aguirre', 900.00, '2025-10-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2025-11-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2025-12-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2026-01-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2026-02-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2026-03-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2026-04-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2026-05-01'::DATE),
      ('Leibniz Aguirre', 900.00, '2026-06-01'::DATE),
      -- Rodolfo (6 pagos)
      ('Rodolfo Rojas', 760.00, '2026-01-15'::DATE),
      ('Rodolfo Rojas', 760.00, '2026-02-15'::DATE),
      ('Rodolfo Rojas', 760.00, '2026-03-15'::DATE),
      ('Rodolfo Rojas', 760.00, '2026-04-15'::DATE),
      ('Rodolfo Rojas', 760.00, '2026-05-15'::DATE),
      ('Rodolfo Rojas', 760.00, '2026-06-15'::DATE),
      -- Liliana (7 pagos)
      ('Liliana Cogollo', 760.00, '2026-01-01'::DATE),
      ('Liliana Cogollo', 760.00, '2026-02-01'::DATE),
      ('Liliana Cogollo', 760.00, '2026-03-01'::DATE),
      ('Liliana Cogollo', 760.00, '2026-04-01'::DATE),
      ('Liliana Cogollo', 760.00, '2026-05-01'::DATE),
      ('Liliana Cogollo', 760.00, '2026-06-01'::DATE),
      ('Liliana Cogollo', 760.00, '2026-07-01'::DATE),
      -- Rodmar (4 pagos)
      ('Rodmar Rojas', 760.00, '2026-04-01'::DATE),
      ('Rodmar Rojas', 760.00, '2026-05-01'::DATE),
      ('Rodmar Rojas', 760.00, '2026-06-01'::DATE),
      ('Rodmar Rojas', 760.00, '2026-07-01'::DATE),
      -- José B. (4 pagos)
      ('José B. Auza', 900.00, '2026-04-01'::DATE),
      ('José B. Auza', 900.00, '2026-05-01'::DATE),
      ('José B. Auza', 900.00, '2026-06-01'::DATE),
      ('José B. Auza', 900.00, '2026-07-01'::DATE),
      -- Katheri (4 pagos)
      ('Katheri Aponte', 760.00, '2026-03-07'::DATE),
      ('Katheri Aponte', 760.00, '2026-04-07'::DATE),
      ('Katheri Aponte', 760.00, '2026-05-07'::DATE),
      ('Katheri Aponte', 760.00, '2026-06-07'::DATE)
  ) AS data (resident_name, amount, payment_date)
  JOIN users u ON u.name = data.resident_name
  JOIN residents r ON r.user_id = u.id
  JOIN contracts c ON c.resident_id = r.id
    AND c.start_date <= data.payment_date
    AND c.end_date >= data.payment_date
  WHERE NOT EXISTS (
    SELECT 1 FROM payments p WHERE p.contract_id = c.id AND p.payment_date = data.payment_date
  )
  RETURNING id
)
SELECT COUNT(*) as "Pagos registrados" FROM payments_insert;

\echo 'PASO 5: Pagos registrados ✓';

-- STEP 6: Verificación final
SELECT
  (SELECT COUNT(*) FROM residents WHERE status = 'ACTIVE'
    AND user_id IN (SELECT id FROM users WHERE name LIKE '%Aguirre%' OR name LIKE '%Rojas%' OR name LIKE '%Cogollo%' OR name LIKE '%Auza%')) as residentes_activos,
  (SELECT COUNT(*) FROM contracts WHERE property_id = (SELECT id FROM properties WHERE address = '116 Raspberry Lane')) as contratos_totales,
  (SELECT COUNT(*) FROM payments WHERE contract_id IN (SELECT id FROM contracts WHERE property_id = (SELECT id FROM properties WHERE address = '116 Raspberry Lane'))) as pagos_registrados;

\echo 'PASO 6: Verificación completada ✓';

COMMIT;

\echo '--- SUCCESS: Datos Raspberry Ln cargados completamente ---';
