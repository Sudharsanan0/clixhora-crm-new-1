-- Phase 1: PostgreSQL Row-Level Security (RLS) Defense-in-Depth Migration
-- Requires connecting as a non-superuser role (e.g. unicrm_app) so RLS policies always apply.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'unicrm_app') THEN
    CREATE ROLE unicrm_app LOGIN PASSWORD 'change_me_in_secrets_manager' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

-- Enable & force RLS on every tenant-owned table
ALTER TABLE "OrganizationMembership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrganizationMembership" FORCE ROW LEVEL SECURITY;

ALTER TABLE "OrganizationModuleOverride" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OrganizationModuleOverride" FORCE ROW LEVEL SECURITY;

ALTER TABLE "Lead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Lead" FORCE ROW LEVEL SECURITY;

ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" FORCE ROW LEVEL SECURITY;

-- Tenant isolation policies driven by per-transaction set_config('app.current_organization_id', ...)
CREATE POLICY tenant_isolation_memberships ON "OrganizationMembership"
  USING ("organizationId" = current_setting('app.current_organization_id', true))
  WITH CHECK ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY tenant_isolation_overrides ON "OrganizationModuleOverride"
  USING ("organizationId" = current_setting('app.current_organization_id', true))
  WITH CHECK ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY tenant_isolation_leads ON "Lead"
  USING ("organizationId" = current_setting('app.current_organization_id', true))
  WITH CHECK ("organizationId" = current_setting('app.current_organization_id', true));

CREATE POLICY tenant_isolation_audit ON "AuditLog"
  USING (
    current_setting('app.is_super_admin', true) = 'true'
    OR "organizationId" = current_setting('app.current_organization_id', true)
  )
  WITH CHECK (
    current_setting('app.is_super_admin', true) = 'true'
    OR "organizationId" = current_setting('app.current_organization_id', true)
  );
