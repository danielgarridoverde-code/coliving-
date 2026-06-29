-- Adds the OWNER role (Authorization v2): a superset of ADMIN for the
-- platform's System Owners (Daniel/Leonela), used to gate financial,
-- audit, and portfolio-intelligence data that must never be assignable
-- to administrators (see Financial Data Restrictions in the authorization
-- architecture). RolesGuard already treats SYSTEM as always-pass and
-- OWNER as just another value in the role list, so no guard changes are
-- needed beyond adding the enum value and updating @Roles() decorators.
ALTER TYPE user_role ADD VALUE 'OWNER';
