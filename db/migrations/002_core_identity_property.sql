-- D1/D2 — CORE, PROPERTY, IDENTITY (multi-tenant root)

CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  status TEXT DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE properties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  name TEXT NOT NULL,
  address TEXT, city TEXT, state TEXT, zip_code TEXT, country TEXT,
  status property_status NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_properties_company ON properties(company_id);

CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  name TEXT NOT NULL,
  monthly_rent NUMERIC(10,2) NOT NULL,
  deposit_amount NUMERIC(10,2) NOT NULL,
  status room_status NOT NULL DEFAULT 'AVAILABLE',
  description TEXT, sqm NUMERIC, capacity INT,
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(property_id, name)
);
CREATE INDEX idx_rooms_property ON rooms(property_id);
CREATE INDEX idx_rooms_company_status ON rooms(company_id, status);

CREATE TABLE shared_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  name TEXT NOT NULL,
  type resource_type NOT NULL,
  status TEXT DEFAULT 'ACTIVE',
  premium_windows JSONB
);
CREATE INDEX idx_shared_resources_property ON shared_resources(property_id);

CREATE TABLE exclusive_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id),
  type TEXT NOT NULL,
  status TEXT DEFAULT 'AVAILABLE'
);
CREATE INDEX idx_exclusive_resources_room ON exclusive_resources(room_id);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  username TEXT, email TEXT, phone TEXT,
  role user_role NOT NULL,
  pin_hash TEXT,
  status TEXT DEFAULT 'ACTIVE',
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ,
  UNIQUE(company_id, username),
  UNIQUE(company_id, email)
);
CREATE INDEX idx_users_company_role ON users(company_id, role);

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  ip TEXT, device TEXT, browser TEXT,
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ
);
CREATE INDEX idx_sessions_user ON sessions(user_id);
