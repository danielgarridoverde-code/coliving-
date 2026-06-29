-- D6 additive: ad-hoc charge description field
ALTER TABLE payment_obligations
  ADD COLUMN IF NOT EXISTS description TEXT;
