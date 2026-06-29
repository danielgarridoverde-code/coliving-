-- D3 — CRM
CREATE TABLE prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  first_name TEXT NOT NULL, last_name TEXT NOT NULL,
  phone TEXT, email TEXT, dob DATE,
  address TEXT, employer TEXT, job_title TEXT, tenure_months INT,
  monthly_income NUMERIC(10,2),
  desired_move_in DATE, stay_duration_months INT, move_reason TEXT,
  vehicle TEXT, plate TEXT, pets BOOLEAN DEFAULT false, smoker BOOLEAN DEFAULT false,
  source TEXT, referred_by_resident_id UUID,
  score NUMERIC,
  status prospect_status NOT NULL DEFAULT 'NEW',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_prospects_company_status ON prospects(company_id, status);

CREATE TABLE prospect_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  checkin_at TIMESTAMPTZ, checkout_at TIMESTAMPTZ,
  interest TEXT, compatibility TEXT, observations TEXT, result TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_prospect_visits_prospect ON prospect_visits(prospect_id);
CREATE INDEX idx_prospect_visits_scheduled ON prospect_visits(scheduled_at);

CREATE TABLE residents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  user_id UUID NOT NULL REFERENCES users(id) UNIQUE,
  room_id UUID REFERENCES rooms(id),
  status resident_status NOT NULL DEFAULT 'ACTIVE',
  birthday DATE,
  move_in_date DATE, move_out_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX idx_residents_room ON residents(room_id);
CREATE INDEX idx_residents_company_status ON residents(company_id, status);

CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID NOT NULL REFERENCES residents(id),
  prospect_id UUID NOT NULL REFERENCES prospects(id),
  status TEXT DEFAULT 'PENDING',
  benefit_type TEXT, benefit_applied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(resident_id, prospect_id)
);

CREATE TABLE waitlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) UNIQUE,
  status TEXT DEFAULT 'ACTIVE',
  priority INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_waitlist_status_priority ON waitlist(status, priority DESC);

-- D4 — LEASING
CREATE TABLE contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  contract_number TEXT NOT NULL,
  resident_id UUID NOT NULL REFERENCES residents(id),
  room_id UUID NOT NULL REFERENCES rooms(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  monthly_rent NUMERIC(10,2) NOT NULL,
  deposit_amount NUMERIC(10,2) NOT NULL,
  status contract_status NOT NULL DEFAULT 'DRAFT',
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(company_id, contract_number),
  CHECK (end_date > start_date)
);
CREATE INDEX idx_contracts_room ON contracts(room_id);
CREATE INDEX idx_contracts_resident ON contracts(resident_id);
CREATE INDEX idx_contracts_property_status ON contracts(property_id, status);
CREATE UNIQUE INDEX uq_one_active_contract_room ON contracts(room_id) WHERE status = 'ACTIVE';
CREATE UNIQUE INDEX uq_one_active_contract_resident ON contracts(resident_id) WHERE status = 'ACTIVE';

CREATE TABLE renewal_processes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  stage TEXT NOT NULL,
  resident_response renewal_response DEFAULT 'NO_RESPONSE',
  admin_decision TEXT,
  new_contract_id UUID REFERENCES contracts(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_renewal_contract ON renewal_processes(contract_id);
CREATE INDEX idx_renewal_stage ON renewal_processes(stage);

CREATE TABLE check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES contracts(id) UNIQUE,
  room_id UUID NOT NULL REFERENCES rooms(id),
  inspected_at TIMESTAMPTZ DEFAULT now(),
  inventory JSONB, notes TEXT
);

CREATE TABLE check_outs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES contracts(id) UNIQUE,
  room_id UUID NOT NULL REFERENCES rooms(id),
  inspected_at TIMESTAMPTZ DEFAULT now(),
  inventory JSONB, damages_found BOOLEAN DEFAULT false,
  settlement JSONB, notes TEXT
);
