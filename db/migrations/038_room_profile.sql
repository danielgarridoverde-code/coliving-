-- 038 — Room profile: inventory catalog + event log

CREATE TABLE room_inventory (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID        NOT NULL REFERENCES companies(id),
  room_id     UUID        NOT NULL REFERENCES rooms(id),
  category    TEXT        NOT NULL CHECK (category IN ('FURNITURE','ELECTRONICS','FIXTURE','APPLIANCE','BEDDING','OTHER')),
  name        TEXT        NOT NULL,
  condition   TEXT        NOT NULL DEFAULT 'GOOD' CHECK (condition IN ('NEW','GOOD','FAIR','POOR','DAMAGED')),
  quantity    INTEGER     NOT NULL DEFAULT 1,
  notes       TEXT,
  added_at    DATE        NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at  TIMESTAMPTZ
);

CREATE INDEX idx_room_inventory_room  ON room_inventory(room_id)              WHERE deleted_at IS NULL;
CREATE INDEX idx_room_inventory_co    ON room_inventory(company_id, room_id)  WHERE deleted_at IS NULL;

CREATE TABLE room_events (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID        NOT NULL REFERENCES companies(id),
  room_id     UUID        NOT NULL REFERENCES rooms(id),
  event_type  TEXT        NOT NULL CHECK (event_type IN (
                'PAINTING','LOCK_CHANGE','REPAIR','CLEANING',
                'FURNITURE_CHANGE','APPLIANCE_CHANGE','INSPECTION','OTHER'
              )),
  description TEXT        NOT NULL,
  event_date  DATE        NOT NULL DEFAULT CURRENT_DATE,
  cost        NUMERIC(12,2),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_room_events_room  ON room_events(room_id, event_date DESC);
CREATE INDEX idx_room_events_co    ON room_events(company_id, room_id);
