-- Migration 050: SUPERSEDED — no-op
--
-- Originally written to seed Raspberry Ln historical resident data, but
-- production already contains this data (6 residents in rooms A–F,
-- 20 contracts, 43 payments — verified 2026-07-12). Running the original
-- seed would have created duplicate users/residents, and its psql-only
-- \echo meta-commands crashed the bootstrap migration runner.
--
-- Kept as a no-op so the _migrations_applied ledger stays sequential.

SELECT 1;
