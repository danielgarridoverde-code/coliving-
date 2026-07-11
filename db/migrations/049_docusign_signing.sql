-- Migration 049: Digital Signature Storage for Leasing Contracts
-- Creates tables for DocuSign envelope tracking and signature verification

CREATE TABLE IF NOT EXISTS signing_envelopes (
  id VARCHAR(255) PRIMARY KEY,
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  contract_id UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
  resident_email VARCHAR(255) NOT NULL,
  admin_email VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL,
  resident_signed_at TIMESTAMP,
  admin_signed_at TIMESTAMP,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'RESIDENT_SIGNED', 'COMPLETED', 'EXPIRED', 'DECLINED')),
  signed_pdf_url TEXT,
  document_hash VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_signing_envelopes_contract ON signing_envelopes(company_id, contract_id);
CREATE INDEX IF NOT EXISTS idx_signing_envelopes_status ON signing_envelopes(company_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_signing_envelopes_expires ON signing_envelopes(expires_at);

-- Audit log for signature events
CREATE TABLE IF NOT EXISTS signature_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  envelope_id VARCHAR(255) NOT NULL REFERENCES signing_envelopes(id) ON DELETE CASCADE,
  event_type VARCHAR(50) NOT NULL CHECK (event_type IN ('CREATED', 'RESIDENT_SIGNED', 'ADMIN_SIGNED', 'EXPIRED', 'DECLINED', 'VERIFICATION_PASSED')),
  event_data JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_signature_events_envelope ON signature_events(envelope_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_signature_events_type ON signature_events(company_id, event_type, created_at DESC);

-- Track signing attempts and failures for compliance
CREATE TABLE IF NOT EXISTS signature_rejections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  envelope_id VARCHAR(255) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  details JSONB,
  resident_email VARCHAR(255),
  rejected_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_signature_rejections_envelope ON signature_rejections(envelope_id);
CREATE INDEX IF NOT EXISTS idx_signature_rejections_date ON signature_rejections(company_id, rejected_at DESC);

-- Grant permissions for leasing flow
ALTER TABLE users ADD COLUMN IF NOT EXISTS can_manage_signatures BOOLEAN DEFAULT FALSE;

-- Index for signature verification webhooks
CREATE INDEX IF NOT EXISTS idx_signing_envelopes_status_expires
  ON signing_envelopes(company_id, status, expires_at)
  WHERE status IN ('PENDING', 'RESIDENT_SIGNED');
