-- Document Classification (Resident Management capability #8).
-- Adds a free-form category tag to `files`, scoped at the application
-- layer (DTO allowlist) rather than a DB enum/CHECK — `files` is
-- polymorphic across entity_type, and a global enum would force every
-- entity type into one taxonomy (and hit the same ALTER TYPE friction
-- seen with user_role/OWNER). RESIDENT-scoped uploads (the only writer
-- of this column today) validate against a fixed allowlist in
-- create-document.dto.ts.

ALTER TABLE files ADD COLUMN category TEXT;
