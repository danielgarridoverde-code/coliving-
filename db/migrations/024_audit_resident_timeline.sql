-- Migration 024: resident timeline support in audit_logs
-- Adds two columns to enable OPERATIONAL/FINANCIAL split and resident-scoped queries.
--
-- `category`: 'OPERATIONAL' (default, safe for existing rows) or 'FINANCIAL' (investment/analytics
--   events — OWNER-only visibility). Existing rows are grandfathered as OPERATIONAL.
-- `resident_id`: populated by AuditService when EventEnvelope.context.resident_id is set.
--   NULL for events with no resident context (property-level, system-level).
--
-- Postgres 16: ALTER TABLE on a partitioned table propagates to all child partitions.
-- CREATE INDEX on a partitioned table creates indexes on all current and future partitions.

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'OPERATIONAL';
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS resident_id UUID;

-- Composite index for the resident timeline query:
--   WHERE company_id=$1 AND resident_id=$2 [AND category='OPERATIONAL'] ORDER BY created_at DESC
CREATE INDEX IF NOT EXISTS idx_audit_logs_resident_timeline
  ON audit_logs (company_id, resident_id, created_at DESC)
  WHERE resident_id IS NOT NULL;
