-- property_amenities: per-property area/amenity definitions.
-- access_type TEXT (not ENUM) — new types require zero migration.
-- shared_resource_id: nullable FK to existing shared_resources rows
--   (used to link Cocina/Laundry to the hourly booking engine).

CREATE TABLE property_amenities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  access_type TEXT NOT NULL DEFAULT 'LIBRE'
    CHECK (access_type IN ('LIBRE','DIA','HORA')),
  opening_time TIME,
  closing_time TIME,
  deposit_required BOOLEAN NOT NULL DEFAULT FALSE,
  deposit_amount NUMERIC(10,2),
  deposit_policy TEXT,
  max_daily_bookings INT NOT NULL DEFAULT 1,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  shared_resource_id UUID REFERENCES shared_resources(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_property_amenities_property ON property_amenities(company_id, property_id);
CREATE UNIQUE INDEX uq_property_amenity_name ON property_amenities(property_id, name);

ALTER TABLE property_amenities ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON property_amenities
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);

-- Day-level bookings for Type B amenities (BBQ, Event Hall, Rooftop, etc.)
-- Capacity is enforced at application level via max_daily_bookings.
CREATE TABLE amenity_day_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  amenity_id UUID NOT NULL REFERENCES property_amenities(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES residents(id),
  booking_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'RESERVED'
    CHECK (status IN ('RESERVED','CONFIRMED','COMPLETED','CANCELLED')),
  deposit_paid NUMERIC(10,2),
  deposit_returned NUMERIC(10,2),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_amenity_day_bookings_amenity ON amenity_day_bookings(amenity_id, booking_date);
CREATE INDEX idx_amenity_day_bookings_resident ON amenity_day_bookings(resident_id);

ALTER TABLE amenity_day_bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON amenity_day_bookings
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);

-- Per-resident access restrictions with optional expiry.
-- blocked=TRUE means the resident cannot access the amenity.
-- expires_at=NULL means the restriction is permanent until removed.
CREATE TABLE amenity_restrictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  amenity_id UUID NOT NULL REFERENCES property_amenities(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES residents(id),
  blocked BOOLEAN NOT NULL DEFAULT TRUE,
  reason TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(amenity_id, resident_id)
);

CREATE INDEX idx_amenity_restrictions_amenity ON amenity_restrictions(amenity_id);
CREATE INDEX idx_amenity_restrictions_resident ON amenity_restrictions(resident_id);

ALTER TABLE amenity_restrictions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON amenity_restrictions
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);
