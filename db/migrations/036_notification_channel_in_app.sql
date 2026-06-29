-- B-027: Add IN_APP to notification_channel enum; add idempotency
-- constraints on payment_obligations and clean up existing duplicates.

-- 1. Add missing IN_APP enum value (safe to re-run; cannot be inside a txn)
ALTER TYPE notification_channel ADD VALUE IF NOT EXISTS 'IN_APP';

-- 2. Remove duplicate payment_obligations rows created by multiple
--    CONTRACT_ACTIVATED events firing on the same contract.
--    Keep the first physical row (ctid) per (contract_id, due_date) pair.
DELETE FROM payment_obligations
WHERE ctid NOT IN (
  SELECT ctid FROM (
    SELECT ctid, ROW_NUMBER() OVER (PARTITION BY contract_id, due_date ORDER BY ctid) AS rn
    FROM payment_obligations
  ) ranked
  WHERE rn = 1
);

-- 3. Enforce uniqueness so future double-fires are idempotent
--    (the listener uses ON CONFLICT (contract_id, due_date) DO NOTHING)
ALTER TABLE payment_obligations
  ADD CONSTRAINT payment_obligations_contract_due_date_key
  UNIQUE (contract_id, due_date);
