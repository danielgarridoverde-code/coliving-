-- ══════════════════════════════════════════════════════════════════
-- Migration 053: Onboarding — identity cross-check + in-app contract e-signature
--
-- The prospect types their legal name + ID number exactly as they appear on
-- the uploaded ID document, so the admin (and later automated OCR) can
-- cross-check they match. They also e-sign the lease in-app: full legal name
-- as signature + explicit consent + timestamp (upgradeable to DocuSign later).
-- ══════════════════════════════════════════════════════════════════

ALTER TABLE prospects
  ADD COLUMN IF NOT EXISTS legal_name          TEXT,          -- nombre legal tal como en el documento
  ADD COLUMN IF NOT EXISTS id_number           TEXT,          -- número de identificación / licencia
  ADD COLUMN IF NOT EXISTS id_doc_verified      BOOLEAN NOT NULL DEFAULT false, -- admin confirmó que coincide
  ADD COLUMN IF NOT EXISTS contract_signature   TEXT,         -- nombre firmado (e-signature)
  ADD COLUMN IF NOT EXISTS contract_signed_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS contract_signed_ip   TEXT;
