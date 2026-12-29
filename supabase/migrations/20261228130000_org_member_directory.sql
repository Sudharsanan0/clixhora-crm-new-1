-- Read-only Org Admin RPC: member directory with email from auth.users.
-- Problem: public.profiles intentionally has no email column; emails live in auth.users.
-- SECURITY-CRITICAL:
-- - SECURITY DEFINER + `set search_path = ''` + fully qualified references.
-- - Guarded at the very top by `public.is_org_admin(p_org)` (active owner/admin
--   with portal_type = 'admin' in p_org); raises SQLSTATE 42501 ('Forbidden') otherwise.
-- - Returns ONLY memberships belonging to `p_org` (invited, active, deactivated).
-- - Exposes ONLY `auth.users.email` (cast to text); no phone, metadata, or last_sign_in_at.
-- - No audit row written (read of caller's own organization member directory).

create or replace function public.org_member_directory(p_org uuid)
returns table (
  membership_id uuid,
  user_id uuid,
  full_name text,
  email text,
  role_key text,
  role_name text,
  portal_type text,
  status text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_org_admin(p_org) then
    raise exception 'Forbidden' using errcode = '42501';
  end if;

  return query
  select
    om.id as membership_id,
    om.user_id,
    p.full_name,
    u.email::text as email,
    r.key as role_key,
    r.name as role_name,
    om.portal_type,
    om.status,
    om.created_at
  from public.organization_memberships om
  join auth.users u
    on u.id = om.user_id
  join public.roles r
    on r.id = om.role_id
   and r.organization_id = p_org
  left join public.profiles p
    on p.id = om.user_id
  where om.organization_id = p_org
  order by om.created_at asc, om.id asc;
end;
$$;

revoke all on function public.org_member_directory(uuid) from public, anon, authenticated;
grant execute on function public.org_member_directory(uuid) to authenticated;
