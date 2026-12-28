-- Read-only Super Admin RPC: list organizations without emails or personal data.
-- SECURITY-CRITICAL:
-- - SECURITY DEFINER + `set search_path = ''` + fully qualified references.
-- - Guarded at the very top by `public.is_platform_admin()` (platform_users row + aal2).
-- - Writes one append-only audit_logs row per call (actor_user_id = auth.uid()).
-- - `member_count` counts active memberships only (matching is_member() and my_portal_access()).

create or replace function public.platform_list_organizations()
returns table (
  id uuid,
  name text,
  status text,
  trial_ends_at timestamptz,
  created_at timestamptz,
  member_count bigint
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  perform public.log_audit(
    null,
    'platform.list_organizations',
    'organization',
    null,
    null,
    null,
    'Super Admin listed organizations'
  );

  return query
  select
    o.id,
    o.name,
    o.status,
    o.trial_ends_at,
    o.created_at,
    count(om.id) filter (where om.status = 'active') as member_count
  from public.organizations o
  left join public.organization_memberships om
    on om.organization_id = o.id
  group by o.id, o.name, o.status, o.trial_ends_at, o.created_at
  order by o.created_at desc, o.name asc;
end;
$$;

revoke all on function public.platform_list_organizations() from public, anon, authenticated;
grant execute on function public.platform_list_organizations() to authenticated;
