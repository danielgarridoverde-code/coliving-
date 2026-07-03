-- Migration 041: Account claim tokens + PIN reset tokens

-- Residents claim their account via a one-time link (admin generates it)
CREATE TABLE IF NOT EXISTS account_claim_tokens (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token       VARCHAR(64) UNIQUE NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '30 days',
  claimed_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_act_user ON account_claim_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_act_token ON account_claim_tokens(token) WHERE claimed_at IS NULL;

-- PIN reset via email or phone
CREATE TABLE IF NOT EXISTS pin_reset_tokens (
  id          UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token       VARCHAR(64) UNIQUE NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '2 hours',
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_prt_user ON pin_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_prt_token ON pin_reset_tokens(token) WHERE used_at IS NULL;

-- GRANT permissions
GRANT SELECT, INSERT, UPDATE ON account_claim_tokens TO coliving;
GRANT SELECT, INSERT, UPDATE ON pin_reset_tokens TO coliving;
GRANT SELECT, INSERT, UPDATE ON account_claim_tokens TO system_worker;
GRANT SELECT, INSERT, UPDATE ON pin_reset_tokens TO system_worker;
