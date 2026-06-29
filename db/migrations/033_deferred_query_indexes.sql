-- B-019/B-020: Composite indexes for queries fixed in this cycle.
-- All list methods now push company_id as mandatory first WHERE clause;
-- these indexes allow the planner to seek directly to tenant rows.

-- insights: listInsights now filters on company_id
CREATE INDEX IF NOT EXISTS idx_insights_company_status
  ON insights(company_id, status, generated_at DESC);

-- recommendations: listRecommendations now filters on company_id
CREATE INDEX IF NOT EXISTS idx_recommendations_company_status
  ON recommendations(company_id, status, created_at DESC);

-- automation_rules: listRules now filters on company_id
CREATE INDEX IF NOT EXISTS idx_automation_rules_company_active
  ON automation_rules(company_id, active, created_at DESC);

-- settings: list() now filters on company_id
CREATE INDEX IF NOT EXISTS idx_settings_company_scope
  ON settings(company_id, scope_type, key);

-- financial_metric_snapshots: getPropertyReport/getRoomReport now filter on company_id
CREATE INDEX IF NOT EXISTS idx_financial_metric_snapshots_company_scope
  ON financial_metric_snapshots(company_id, scope_type, scope_id, period);

-- notifications: support fast recipient-scoped queries by notification dispatcher.
-- The dispatcher does SELECT by resident_id via a residents JOIN, but this index
-- helps the notification status update (UPDATE WHERE id=$1 AND company_id is handled
-- by PK) and any admin "list my notifications" query.
CREATE INDEX IF NOT EXISTS idx_notifications_company_user_status
  ON notifications(company_id, user_id, status, created_at DESC);
