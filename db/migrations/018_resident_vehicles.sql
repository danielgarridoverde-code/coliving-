-- Resident Management capability #6 (Vehicles). No company_id column;
-- tenancy inherited via resident_id -> residents.company_id, following the
-- FK-join RLS pattern established in 012/013/016. No financial, billing, or
-- parking-fee integration — identifying info only.

CREATE TABLE resident_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID NOT NULL REFERENCES residents(id),
  make TEXT,
  model TEXT,
  color TEXT,
  license_plate TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_resident_vehicles_resident ON resident_vehicles(resident_id);

ALTER TABLE resident_vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON resident_vehicles
  USING (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = resident_vehicles.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM residents res WHERE res.id = resident_vehicles.resident_id
      AND res.company_id = current_setting('app.company_id')::uuid
  ));
