-- Authorization v2 foundation: per-module permission grants for ADMIN users.
-- OWNER and SYSTEM bypass module checks entirely (see roles.guard.ts);
-- an ADMIN's access to a given module is gated on a row existing here.
--
-- `module` is TEXT, not an enum/CHECK list: the module taxonomy used by
-- @RequiresModule is finalized during the controller-by-controller rollout
-- (separate, later work), not this foundation migration. Validation of
-- module names happens at the application layer (decorator/guard).
--
-- Revocation is a hard delete (no revoked_at) — grants are additive rows,
-- removing one removes the access. company_id-scoped, so RLS is applied
-- directly here with the same tenant_isolation policy as the 008 loop body.

CREATE TABLE admin_module_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  admin_user_id UUID NOT NULL REFERENCES users(id),
  module TEXT NOT NULL,
  granted_by UUID NOT NULL REFERENCES users(id),
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(company_id, admin_user_id, module)
);

ALTER TABLE admin_module_permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON admin_module_permissions
  USING (company_id = current_setting('app.company_id')::uuid)
  WITH CHECK (company_id = current_setting('app.company_id')::uuid);
