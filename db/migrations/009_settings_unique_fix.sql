-- Fix settings upsert: UNIQUE(scope_type, scope_id, key) does not match rows
-- with scope_id IS NULL (COMPANY-scope settings), since NULL <> NULL in
-- Postgres uniqueness checks. Replace with an expression index that
-- normalizes NULL scope_id, used as the ON CONFLICT target.
ALTER TABLE settings DROP CONSTRAINT IF EXISTS settings_scope_type_scope_id_key_key;

CREATE UNIQUE INDEX uq_settings_scope_key
  ON settings (scope_type, COALESCE(scope_id, '00000000-0000-0000-0000-000000000000'::uuid), key);
