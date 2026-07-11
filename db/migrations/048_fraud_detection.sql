-- Migration 048: Fraud Detection Tables & Indexes

-- Fraud checks log
CREATE TABLE IF NOT EXISTS fraud_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  check_type VARCHAR(50) NOT NULL,  -- 'DUPLICATE_EMAIL', 'DUPLICATE_PHONE', 'DUPLICATE_ID', 'SUSPICIOUS_PATTERN'
  result VARCHAR(20) NOT NULL,  -- 'PASS', 'FAIL', 'MANUAL_REVIEW'
  severity VARCHAR(20),  -- 'LOW', 'MEDIUM', 'HIGH'
  details JSONB,  -- { duplicate_prospect_id, matching_fields, previous_status, days_since_previous }
  matched_prospect_ids UUID[],  -- array of duplicate prospect IDs
  checked_at TIMESTAMPTZ DEFAULT NOW(),
  flagged_by UUID,  -- admin_id if manually reviewed
  resolution VARCHAR(50),  -- 'APPROVED', 'REJECTED', 'BLOCKED'
  resolved_at TIMESTAMPTZ,

  CONSTRAINT fk_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  CONSTRAINT fk_prospect FOREIGN KEY (prospect_id) REFERENCES prospects(id) ON DELETE CASCADE
);

-- Reapplication blocks (prevent immediate re-applications)
CREATE TABLE IF NOT EXISTS reapplication_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  reason VARCHAR(50) NOT NULL,  -- 'REJECTED', 'FRAUD_DETECTED', 'DECLINED_OFFER'
  blocked_until TIMESTAMPTZ NOT NULL,
  can_reapply_after_days INT DEFAULT 60,
  blocked_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT fk_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
  CONSTRAINT fk_prospect FOREIGN KEY (prospect_id) REFERENCES prospects(id) ON DELETE CASCADE,
  CONSTRAINT unique_prospect_block UNIQUE (prospect_id, company_id)
);

-- Application logs (track source/device for pattern detection)
CREATE TABLE IF NOT EXISTS application_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  prospect_id UUID REFERENCES prospects(id) ON DELETE CASCADE,
  device_id VARCHAR(255),  -- fingerprint
  ip_address INET,  -- PostgreSQL INET type for IPs
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT fk_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_fraud_checks_prospect ON fraud_checks(prospect_id);
CREATE INDEX idx_fraud_checks_company ON fraud_checks(company_id);
CREATE INDEX idx_fraud_checks_result ON fraud_checks(result);
CREATE INDEX idx_fraud_checks_severity ON fraud_checks(severity);
CREATE INDEX idx_fraud_checks_checked_at ON fraud_checks(checked_at DESC);

CREATE INDEX idx_reapplication_blocks_prospect ON reapplication_blocks(prospect_id);
CREATE INDEX idx_reapplication_blocks_company ON reapplication_blocks(company_id);
CREATE INDEX idx_reapplication_blocks_until ON reapplication_blocks(blocked_until);

CREATE INDEX idx_application_logs_prospect ON application_logs(prospect_id);
CREATE INDEX idx_application_logs_company ON application_logs(company_id);
CREATE INDEX idx_application_logs_device ON application_logs(device_id);
CREATE INDEX idx_application_logs_ip ON application_logs(ip_address);
CREATE INDEX idx_application_logs_created ON application_logs(created_at DESC);
CREATE INDEX idx_application_logs_company_created ON application_logs(company_id, created_at DESC);

-- Composite index for finding suspicious patterns
CREATE INDEX idx_application_logs_device_company_time
  ON application_logs(company_id, device_id, created_at DESC);

COMMIT;
