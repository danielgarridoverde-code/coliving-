-- B-026: Grant missing privileges to the coliving and system_worker roles.
--
-- Before B-022 the app ran as the superuser (danielgarridoverde) which bypasses
-- all privilege checks. After B-022 switched DATABASE_URL to the unprivileged
-- `coliving` role, any table that was created in migrations 001-025 without an
-- explicit GRANT caused a "Insufficient database privileges" 403 on write paths
-- (e.g. POST /contracts, POST /tickets with property_id lookup, etc.)
--
-- This migration grants the minimum necessary privileges and ensures new tables
-- created by future migrations are covered automatically via DEFAULT PRIVILEGES.

-- Core app role
GRANT USAGE ON SCHEMA public TO coliving;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO coliving;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO coliving;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO coliving;

-- Background job role (cron scheduler runs as system_worker)
GRANT USAGE ON SCHEMA public TO system_worker;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO system_worker;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO system_worker;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO system_worker;

-- Ensure future tables/sequences created by the superuser are auto-granted
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO coliving;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON SEQUENCES TO coliving;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO system_worker;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON SEQUENCES TO system_worker;
