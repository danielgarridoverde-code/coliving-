-- ══════════════════════════════════════════════════════════════════
-- Migration 059: Proveedores (providers)
-- Lista de proveedores por empresa para reusar en Gastos: se crean una
-- vez (o al escribir uno nuevo en un gasto) y luego solo se eligen.
-- expenses.vendor sigue guardando el NOMBRE (denormalizado) → compatible
-- con los gastos existentes; esta tabla es la fuente del selector.
-- ══════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS providers (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id),
  name        TEXT NOT NULL,
  phone       TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un proveedor por nombre (case-insensitive) por empresa → evita duplicados.
CREATE UNIQUE INDEX IF NOT EXISTS uq_providers_company_name
  ON providers (company_id, lower(name));

-- RLS defense-in-depth (igual patrón que el resto de tablas por empresa).
ALTER TABLE providers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON providers;
CREATE POLICY tenant_isolation ON providers
  USING (company_id = current_setting('app.company_id', true)::uuid)
  WITH CHECK (company_id = current_setting('app.company_id', true)::uuid);
