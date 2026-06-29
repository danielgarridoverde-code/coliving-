-- Resident Management capability #7 (Emergency Contacts). No company_id
-- column; tenancy inherited via resident_id -> residents.company_id,
-- following the FK-join RLS pattern established in 012/013.

CREATE TABLE resident_emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID NOT NULL REFERENCES residents(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  relationship TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_resident_emergency_contacts_resident ON resident_emergency_contacts(resident_id);
CREATE UNIQUE INDEX uq_resident_emergency_contacts_primary
  ON resident_emergency_contacts(resident_id) WHERE is_primary;

ALTER TABLE resident_emergency_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON resident_emergency_contacts
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = resident_emergency_contacts.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = resident_emergency_contacts.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));
