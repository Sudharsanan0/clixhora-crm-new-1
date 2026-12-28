-- Stage 3B-3 Lockdown (QA 3B-3 Stage 4 Condition):
-- - Restrict platform writes on public.organizations to platform_role IN ('owner', 'admin') with aal2.
-- - Drop organizations DELETE policy and revoke DELETE grant from anon/authenticated (closing an org = UPDATE status = 'deactivated').
-- - Revoke direct EXECUTE on public.log_audit() from authenticated (all real callers are SECURITY DEFINER),
--   while retaining log_audit()'s internal is_member / is_platform_admin checks as defense in depth.

-- ---------------------------------------------------------------------------
-- 1. Helper: public.is_platform_writer()
--    True only when caller passes is_platform_admin() (platform_users + aal2)
--    AND holds platform_role IN ('owner', 'admin').
-- ---------------------------------------------------------------------------
create or replace function public.is_platform_writer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin()
    and exists (
      select 1
      from public.platform_users pu
      where pu.user_id = auth.uid()
        and pu.platform_role in ('owner', 'admin')
    );
$$;

revoke all on function public.is_platform_writer() from public, anon, authenticated;
grant execute on function public.is_platform_writer() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. organizations: require is_platform_writer() for INSERT/UPDATE, and remove
--    all client DELETE access (hard-delete disabled; close via status = 'deactivated').
-- ---------------------------------------------------------------------------
drop policy if exists organizations_insert_platform_admin on public.organizations;
drop policy if exists organizations_update_platform_admin on public.organizations;
drop policy if exists organizations_delete_platform_admin on public.organizations;

create policy organizations_insert_platform_writer
  on public.organizations
  for insert
  to authenticated
  with check (public.is_platform_writer());

create policy organizations_update_platform_writer
  on public.organizations
  for update
  to authenticated
  using (public.is_platform_writer())
  with check (public.is_platform_writer());

revoke delete on table public.organizations from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. log_audit(): internal-only (called by SECURITY DEFINER RPCs); block direct
--    calls from clients so authenticated users cannot forge audit events.
-- ---------------------------------------------------------------------------
revoke all on function public.log_audit(uuid, text, text, text, jsonb, jsonb, text) from public, anon, authenticated;
