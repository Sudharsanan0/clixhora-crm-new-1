-- QA Stage 3B Backend Finding #1 (Medium):
-- Guard direct calls to public.org_has_other_active_owner(p_org, p_exclude_id)
-- so arbitrary authenticated users cannot probe another tenant's active-owner
-- status or acquire another tenant's advisory lock.
--
-- Why EXECUTE remains granted to `authenticated`:
--   public.protect_membership_owner_and_identity() is intentionally
--   SECURITY INVOKER (so `current_user = 'authenticated'` accurately identifies
--   direct client writes vs service_role/postgres). When an authenticated owner
--   demotes/deactivates a peer owner, that trigger runs as `authenticated` and
--   invokes public.org_has_other_active_owner(...), so `authenticated` still
--   requires EXECUTE privilege.
--
-- Inside triggers (pg_trigger_depth() > 0), behaviour is completely unchanged.
-- When called directly (pg_trigger_depth() = 0), only `service_role` or an
-- active owner of `p_org` (public.is_org_owner(p_org) is true) is allowed;
-- every other caller raises SQLSTATE 42501 ('Forbidden') before taking the
-- advisory lock.
--
-- Uses current_setting('role', true) rather than current_user or auth.role()
-- because inside a SECURITY DEFINER function current_user is the function owner
-- (`postgres`), whereas current_setting('role', true) preserves the caller's
-- active Postgres role and cannot be spoofed via request.jwt.claims.

create or replace function public.org_has_other_active_owner(
  p_org uuid,
  p_exclude_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if pg_catalog.pg_trigger_depth() = 0 then
    if coalesce(pg_catalog.current_setting('role', true), '') <> 'service_role'
       and not coalesce(public.is_org_owner(p_org), false) then
      raise exception 'Forbidden' using errcode = '42501';
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtext('org_owner:' || p_org::text));

  return exists (
    select 1
    from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.organization_id = p_org
      and (p_exclude_id is null or om.id <> p_exclude_id)
      and om.status = 'active'
      and r.organization_id = p_org
      and r.key = 'owner'
  );
end;
$$;

revoke all on function public.org_has_other_active_owner(uuid, uuid) from public, anon, authenticated;
grant execute on function public.org_has_other_active_owner(uuid, uuid) to authenticated, service_role;
