-- Firma digital: audit trail para cumplimiento ESIGN Act (15 U.S.C. §7001) y Tennessee UETA
ALTER TABLE contracts
  ADD COLUMN IF NOT EXISTS signer_email       TEXT,
  ADD COLUMN IF NOT EXISTS signer_ip          TEXT,
  ADD COLUMN IF NOT EXISTS signer_user_agent  TEXT,
  ADD COLUMN IF NOT EXISTS consent_given_at   TIMESTAMPTZ;

COMMENT ON COLUMN contracts.signer_email      IS 'Email del firmante al momento de la firma — evidencia de identidad';
COMMENT ON COLUMN contracts.signer_ip         IS 'IP del firmante — parte del registro de auditoría ESIGN';
COMMENT ON COLUMN contracts.signer_user_agent IS 'User-agent del firmante — parte del registro de auditoría ESIGN';
COMMENT ON COLUMN contracts.consent_given_at  IS 'Timestamp en que el residente marcó el checkbox de consentimiento electrónico';
