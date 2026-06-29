-- D6 — FINANCE (OPERATIONAL)
CREATE TABLE payment_obligations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  due_date DATE NOT NULL,
  amount_due NUMERIC(10,2) NOT NULL,
  amount_paid NUMERIC(10,2) NOT NULL DEFAULT 0,
  status obligation_status NOT NULL DEFAULT 'PENDING'
);
CREATE INDEX idx_obligations_due ON payment_obligations(due_date, status);
CREATE INDEX idx_obligations_contract ON payment_obligations(contract_id);

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  obligation_id UUID REFERENCES payment_obligations(id),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  resident_id UUID NOT NULL REFERENCES residents(id),
  amount NUMERIC(10,2) NOT NULL,
  payment_date DATE NOT NULL,
  method payment_method NOT NULL,
  status TEXT DEFAULT 'CONFIRMED',
  receipt_file_id UUID,
  recorded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_payments_contract ON payments(contract_id);
CREATE INDEX idx_payments_resident ON payments(resident_id);

CREATE TABLE incomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  room_id UUID NOT NULL REFERENCES rooms(id),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  resident_id UUID NOT NULL REFERENCES residents(id),
  type income_type NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  payment_id UUID REFERENCES payments(id),
  income_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_incomes_property_date ON incomes(property_id, income_date);
CREATE INDEX idx_incomes_room_date ON incomes(room_id, income_date);

CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  room_id UUID REFERENCES rooms(id),
  category expense_category NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  expense_date DATE NOT NULL,
  vendor TEXT,
  responsible UUID REFERENCES users(id),
  evidence_file_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_expenses_property_date ON expenses(property_id, expense_date);

CREATE TABLE deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  contract_id UUID NOT NULL REFERENCES contracts(id) UNIQUE,
  resident_id UUID NOT NULL REFERENCES residents(id),
  amount NUMERIC(10,2) NOT NULL,
  status deposit_status NOT NULL DEFAULT 'PENDING',
  returned_amount NUMERIC(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- D7 — COMPLIANCE
CREATE TABLE rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  type TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE warnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID NOT NULL REFERENCES residents(id),
  rule_id UUID REFERENCES rules(id),
  level INT NOT NULL CHECK (level BETWEEN 1 AND 3),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_warnings_resident ON warnings(resident_id);

CREATE TABLE penalties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  contract_id UUID NOT NULL REFERENCES contracts(id),
  resident_id UUID NOT NULL REFERENCES residents(id),
  type penalty_type NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  reason TEXT NOT NULL,
  evidence_file_id UUID,
  responsible_user_id UUID NOT NULL REFERENCES users(id),
  status penalty_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_penalties_contract ON penalties(contract_id);
CREATE INDEX idx_penalties_status ON penalties(status);

-- D8 — SHARED RESOURCES / EQUITY
CREATE TABLE reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  resource_id UUID NOT NULL REFERENCES shared_resources(id),
  resident_id UUID NOT NULL REFERENCES residents(id),
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_premium BOOLEAN DEFAULT false,
  status reservation_status NOT NULL DEFAULT 'RESERVED',
  created_at TIMESTAMPTZ DEFAULT now(),
  CHECK (end_time > start_time)
);
CREATE INDEX idx_reservations_resource_time ON reservations(resource_id, start_time, end_time);
CREATE INDEX idx_reservations_resident ON reservations(resident_id);
CREATE UNIQUE INDEX uq_reservation_slot ON reservations(resource_id, start_time)
  WHERE status IN ('RESERVED','ACTIVE');

CREATE TABLE equity_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID NOT NULL REFERENCES residents(id),
  resource_type resource_type NOT NULL,
  premium_count INT DEFAULT 0, normal_count INT DEFAULT 0,
  cancellations INT DEFAULT 0, releases INT DEFAULT 0, no_shows INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(resident_id, resource_type)
);

CREATE TABLE premium_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL REFERENCES shared_resources(id),
  slot_start TIMESTAMPTZ NOT NULL, slot_end TIMESTAMPTZ NOT NULL,
  resident_id UUID NOT NULL REFERENCES residents(id),
  offered_at TIMESTAMPTZ DEFAULT now(),
  response_deadline TIMESTAMPTZ NOT NULL,
  response TEXT DEFAULT 'PENDING'
);
CREATE INDEX idx_premium_assignments_resource ON premium_assignments(resource_id, slot_start);

-- D9 — OPERATIONS
CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  room_id UUID REFERENCES rooms(id),
  resident_id UUID REFERENCES residents(id),
  category ticket_category NOT NULL,
  priority ticket_priority NOT NULL DEFAULT 'MEDIUM',
  status ticket_status NOT NULL DEFAULT 'NEW',
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_tickets_property_status ON tickets(property_id, status);
CREATE INDEX idx_tickets_priority ON tickets(priority, status);

CREATE TABLE maintenance_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES tickets(id),
  responsible TEXT, cost NUMERIC(10,2), scheduled_date DATE,
  status TEXT DEFAULT 'PENDING',
  expense_id UUID REFERENCES expenses(id)
);
CREATE INDEX idx_maintenance_ticket ON maintenance_orders(ticket_id);

-- D10 — VISITS
CREATE TABLE resident_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID NOT NULL REFERENCES residents(id),
  visitor_name TEXT NOT NULL, phone TEXT, vehicle TEXT, plate TEXT,
  scheduled_at TIMESTAMPTZ NOT NULL,
  checkin_at TIMESTAMPTZ, checkout_at TIMESTAMPTZ,
  status TEXT DEFAULT 'REGISTERED'
);
CREATE INDEX idx_resident_visits_resident ON resident_visits(resident_id, scheduled_at);

-- D12 — VACANCY
CREATE TABLE vacancies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  room_id UUID NOT NULL REFERENCES rooms(id),
  property_id UUID NOT NULL REFERENCES properties(id),
  type vacancy_type NOT NULL,
  available_date DATE,
  reason TEXT, priority TEXT DEFAULT 'MEDIUM', status TEXT DEFAULT 'OPEN',
  created_at TIMESTAMPTZ DEFAULT now(),
  resolved_at TIMESTAMPTZ
);
CREATE INDEX idx_vacancies_status ON vacancies(status, type);
CREATE INDEX idx_vacancies_room ON vacancies(room_id);
