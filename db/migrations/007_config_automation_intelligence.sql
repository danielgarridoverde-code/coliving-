-- CONFIG / SUPPORT
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  scope_type TEXT NOT NULL, scope_id UUID,
  key TEXT NOT NULL, value JSONB NOT NULL,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(scope_type, scope_id, key)
);

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  type TEXT NOT NULL,
  related_entity_type TEXT, related_entity_id UUID,
  due_at TIMESTAMPTZ, status TEXT DEFAULT 'PENDING',
  assigned_to UUID REFERENCES users(id),
  workflow_instance_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_tasks_assigned_status ON tasks(assigned_to, status);
CREATE INDEX idx_tasks_due ON tasks(due_at) WHERE status = 'PENDING';

CREATE TABLE activities (
  id BIGSERIAL,
  company_id UUID NOT NULL REFERENCES companies(id),
  entity_type TEXT NOT NULL, entity_id UUID NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);
CREATE INDEX idx_activities_entity ON activities(entity_type, entity_id);
CREATE TABLE activities_2026_06 PARTITION OF activities
  FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE activities_2026_07 PARTITION OF activities
  FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');

-- AUTOMATION ENGINE
CREATE TABLE automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  name TEXT NOT NULL,
  trigger_type trigger_type NOT NULL,
  trigger_definition JSONB NOT NULL,
  action_sequence JSONB NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_automation_rules_active ON automation_rules(company_id, active);

CREATE TABLE workflow_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  automation_rule_id UUID NOT NULL REFERENCES automation_rules(id),
  related_entity_type TEXT, related_entity_id UUID,
  current_step TEXT, status TEXT NOT NULL DEFAULT 'RUNNING',
  context JSONB,
  started_at TIMESTAMPTZ DEFAULT now(), completed_at TIMESTAMPTZ
);
CREATE INDEX idx_workflow_entity ON workflow_instances(related_entity_type, related_entity_id);
CREATE INDEX idx_workflow_status ON workflow_instances(status);

ALTER TABLE tasks ADD CONSTRAINT fk_tasks_workflow FOREIGN KEY (workflow_instance_id) REFERENCES workflow_instances(id);

-- D16 — DECISION INTELLIGENCE
CREATE TABLE correlation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  name TEXT NOT NULL,
  triggers_on JSONB NOT NULL, causal_link_to JSONB NOT NULL, insight_template JSONB NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  correlation_rule_id UUID REFERENCES correlation_rules(id),
  scope_type TEXT NOT NULL, scope_id UUID NOT NULL,
  category insight_category NOT NULL,
  finding TEXT NOT NULL, cause TEXT, forecast TEXT, recommendation TEXT,
  confidence NUMERIC(4,3), severity insight_severity NOT NULL DEFAULT 'INFO',
  status insight_status NOT NULL DEFAULT 'OPEN',
  related_entity_refs JSONB,
  generated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_insights_scope ON insights(scope_type, scope_id);
CREATE INDEX idx_insights_status ON insights(company_id, status, severity);

CREATE TABLE forecasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  scope_type TEXT NOT NULL, scope_id UUID NOT NULL,
  metric TEXT NOT NULL, period DATE NOT NULL,
  projected_value NUMERIC(14,4), projection_method TEXT,
  generated_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_forecasts_scope ON forecasts(scope_type, scope_id, metric, period);

CREATE TABLE recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  insight_id UUID NOT NULL REFERENCES insights(id),
  action_type TEXT NOT NULL, description TEXT NOT NULL,
  expected_impact JSONB, status TEXT NOT NULL DEFAULT 'PENDING',
  linked_task_id UUID REFERENCES tasks(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_recommendations_status ON recommendations(company_id, status);
