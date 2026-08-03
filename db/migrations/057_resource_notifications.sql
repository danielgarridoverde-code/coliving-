-- 057_resource_notifications.sql
-- Sistema de notificaciones editable para turnos de cocina/lavandería.
-- El admin decide qué áreas notifican, cuánto antes de iniciar y cuánto antes de terminar.

-- 1) Config editable por el admin (una fila por empresa + tipo de recurso).
CREATE TABLE IF NOT EXISTS resource_notification_settings (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id          UUID NOT NULL REFERENCES companies(id),
  resource_type       TEXT NOT NULL,                 -- KITCHEN | LAUNDRY
  notify_enabled      BOOLEAN NOT NULL DEFAULT TRUE, -- ¿esta área envía notificaciones?
  minutes_before_start INT NOT NULL DEFAULT 5,       -- aviso antes de iniciar el turno
  minutes_before_end   INT NOT NULL DEFAULT 5,       -- aviso antes de terminar el turno
  notify_on_book      BOOLEAN NOT NULL DEFAULT TRUE, -- avisar a todos cuando alguien toma turno
  notify_on_release   BOOLEAN NOT NULL DEFAULT TRUE, -- avisar a todos cuando alguien libera turno
  updated_at          TIMESTAMPTZ DEFAULT now(),
  UNIQUE (company_id, resource_type)
);

-- Semilla: KITCHEN y LAUNDRY para cada empresa existente (5 min por defecto).
INSERT INTO resource_notification_settings (company_id, resource_type)
SELECT c.id, t.rt
  FROM companies c
  CROSS JOIN (VALUES ('KITCHEN'), ('LAUNDRY')) AS t(rt)
 WHERE c.deleted_at IS NULL
ON CONFLICT (company_id, resource_type) DO NOTHING;

-- 2) Tracking de recordatorios en cada turno (para que cada aviso se mande una sola vez).
ALTER TABLE reservations
  ADD COLUMN IF NOT EXISTS start_reminder_sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS end_reminder_sent_at   TIMESTAMPTZ;

-- 3) Historial de limpieza (botón "limpieza hecha").
CREATE TABLE IF NOT EXISTS resource_cleaning_log (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    UUID NOT NULL REFERENCES companies(id),
  resource_type TEXT NOT NULL,
  done_by       UUID,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cleaning_log_company ON resource_cleaning_log(company_id, created_at DESC);
