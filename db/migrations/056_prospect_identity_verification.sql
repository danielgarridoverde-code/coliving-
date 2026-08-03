-- 056_prospect_identity_verification.sql
-- Candado manual de identidad (fallas 2 y 3 de la auditoría del flujo de prospectos):
-- el admin debe confirmar explícitamente que revisó el documento de identidad
-- antes de poder aprobar el contrato. No auto-verifica, pero impide aprobar a
-- ciegas y deja rastro de quién y cuándo verificó.

ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS identity_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS identity_verified_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS identity_verified_by UUID,
  ADD COLUMN IF NOT EXISTS identity_verification_notes TEXT;
