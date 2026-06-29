-- ROW-LEVEL SECURITY — applied to every table with company_id
-- Session variable set per request: SELECT set_config('app.company_id', $1, true);

DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'properties','rooms','shared_resources','users',
    'prospects','residents','contracts',
    'payment_obligations','payments','incomes','expenses','deposits',
    'rules','penalties','reservations','tickets','vacancies',
    'notifications','audit_logs','files',
    'property_acquisitions','capex_entries','financing_arrangements',
    'property_valuations','financial_metric_snapshots','portfolio_snapshots','sale_scenarios',
    'settings','tasks','activities',
    'automation_rules','workflow_instances',
    'correlation_rules','insights','forecasts','recommendations'
  ])
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I
         USING (company_id = current_setting(''app.company_id'')::uuid)
         WITH CHECK (company_id = current_setting(''app.company_id'')::uuid);', t);
  END LOOP;
END $$;

-- SYSTEM role bypass (for cron/automation jobs that operate cross-tenant)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'system_worker') THEN
    CREATE ROLE system_worker BYPASSRLS;
  END IF;
END $$;
