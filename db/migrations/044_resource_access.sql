-- Migration 044: per-resident resource access control
-- Allows admin to toggle which shared areas each resident can use

ALTER TABLE residents
  ADD COLUMN IF NOT EXISTS allowed_resources TEXT[]
    NOT NULL DEFAULT ARRAY['KITCHEN','LAUNDRY','PARKING','GYM'];

-- Existing residents get full access
UPDATE residents SET allowed_resources = ARRAY['KITCHEN','LAUNDRY','PARKING','GYM']
  WHERE allowed_resources IS NULL;
