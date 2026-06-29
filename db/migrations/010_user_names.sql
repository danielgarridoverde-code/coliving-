-- residency/correlation/compliance queries join users.first_name/last_name, which
-- never existed on the users table — add them so those queries stop failing.
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name TEXT;
