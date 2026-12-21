-- Stage 3A hardening: Owner protection, immutable membership identity, and
-- atomic role update when re-inviting a pending ('invited') member.
-- SECURITY-CRITICAL:
-- - Helper/RPC functions use SECURITY DEFINER, `set search_path = ''`, and explicit grants.

-- ---------------------------------------------------------------------------
-- 1. Helper: is_org_owner(org uuid)
--    True only when auth.uid() holds an active 'owner' membership in `org`.
-- ---------------------------------------------------------------------------
create or replace function public.is_org_owner(org uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.organization_memberships om
      join public.roles r on r.id = om.role_id
      where om.organization_id = org
        and om.user_id = auth.uid()
        and om.status = 'active'
        and r.organization_id = org
        and r.key = 'owner'
    );
$$;

revoke all on function public.is_org_owner(uuid) from public, anon, authenticated;
grant execute on function public.is_org_owner(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 1b. Helper: org_has_other_active_owner(p_org uuid, p_exclude_id uuid)
--     SECURITY DEFINER helper used by the membership protection triggers so
--     last-owner checks never recurse or hit caller RLS visibility limits.
-- ---------------------------------------------------------------------------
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

-- ---------------------------------------------------------------------------
-- 2. BEFORE INSERT OR UPDATE trigger on organization_memberships (SECURITY INVOKER
--    so current_user accurately identifies 'authenticated' vs 'postgres'/'service_role'):
--    - On UPDATE, user_id and organization_id can never change.
--    - Nobody except an active owner may assign the 'owner' role.
--    - Nobody except an active owner may change, demote, or deactivate an owner.
--    - An organization must always keep at least one active owner.
-- ---------------------------------------------------------------------------
create or replace function public.protect_membership_owner_and_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_new_role_key text;
  v_old_role_key text;
begin
  select r.key
  into v_new_role_key
  from public.roles r
  where r.id = new.role_id
    and r.organization_id = new.organization_id;

  if tg_op = 'INSERT' then
    if v_new_role_key = 'owner'
       and current_user = 'authenticated'
       and not public.is_org_owner(new.organization_id) then
      raise exception 'Forbidden: only an organization owner may assign the owner role';
    end if;
    return new;
  end if;

  -- tg_op = 'UPDATE': user_id and organization_id are strictly immutable.
  if new.organization_id is distinct from old.organization_id
     or new.user_id is distinct from old.user_id then
    raise exception 'Cannot change organization_id or user_id on an existing membership';
  end if;

  select r.key
  into v_old_role_key
  from public.roles r
  where r.id = old.role_id
    and r.organization_id = old.organization_id;

  if v_new_role_key = 'owner'
     and v_old_role_key is distinct from 'owner'
     and current_user = 'authenticated'
     and not public.is_org_owner(old.organization_id) then
    raise exception 'Forbidden: only an organization owner may assign the owner role';
  end if;

  if v_old_role_key = 'owner' then
    if current_user = 'authenticated'
       and not public.is_org_owner(old.organization_id) then
      raise exception 'Forbidden: only an organization owner may modify an owner membership';
    end if;

    if old.status = 'active'
       and (new.status <> 'active' or v_new_role_key is distinct from 'owner') then
      if not public.org_has_other_active_owner(old.organization_id, old.id) then
        raise exception 'Organization must keep at least one active owner';
      end if;
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.protect_membership_owner_and_identity() from public, anon, authenticated;

create trigger trg_organization_memberships_protect_owner
  before insert or update on public.organization_memberships
  for each row
  execute function public.protect_membership_owner_and_identity();

-- ---------------------------------------------------------------------------
-- 3. AFTER DELETE trigger on organization_memberships:
--    Prevent removing the last active owner while the organization still exists
--    (allows ON DELETE CASCADE when deleting an organization itself).
-- ---------------------------------------------------------------------------
create or replace function public.protect_last_org_owner_on_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_role_key text;
begin
  if old.status <> 'active' then
    return null;
  end if;

  select r.key
  into v_old_role_key
  from public.roles r
  where r.id = old.role_id;

  if v_old_role_key = 'owner'
     and exists (
       select 1
       from public.organizations o
       where o.id = old.organization_id
     ) then
    if not public.org_has_other_active_owner(old.organization_id, null) then
      raise exception 'Organization must keep at least one active owner';
    end if;
  end if;

  return null;
end;
$$;

revoke all on function public.protect_last_org_owner_on_delete() from public, anon, authenticated;

create trigger trg_organization_memberships_protect_last_owner_delete
  after delete on public.organization_memberships
  for each row
  execute function public.protect_last_org_owner_on_delete();

-- ---------------------------------------------------------------------------
-- 4. Service-role-only helper: atomically update role_id & portal_type for a
--    pending ('invited') membership and write an audit_logs entry.
-- ---------------------------------------------------------------------------
create or replace function public.update_invited_membership_role(
  p_org uuid,
  p_user uuid,
  p_role_key text,
  p_portal_type text,
  p_updated_by uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text := btrim(coalesce(p_role_key, ''));
  v_new_role_id uuid;
  v_membership_id uuid;
  v_old_role_id uuid;
  v_old_role_key text;
  v_old_portal_type text;
  v_status text;
begin
  if p_org is null or p_user is null or p_updated_by is null then
    raise exception 'Organization, target user, and actor are required';
  end if;

  if p_portal_type not in ('admin', 'employee') then
    raise exception 'Invalid portal_type';
  end if;

  if v_role_key = '' or v_role_key = 'owner' then
    raise exception 'Invalid invited role key';
  end if;

  if (v_role_key = 'admin' and p_portal_type <> 'admin')
     or (v_role_key <> 'admin' and p_portal_type <> 'employee') then
    raise exception 'Role and portal_type mismatch';
  end if;

  select r.id
  into v_new_role_id
  from public.roles r
  where r.organization_id = p_org
    and r.key = v_role_key;

  if v_new_role_id is null then
    raise exception 'Role not found in target organization';
  end if;

  select om.id, om.role_id, r.key, om.portal_type, om.status
  into v_membership_id, v_old_role_id, v_old_role_key, v_old_portal_type, v_status
  from public.organization_memberships om
  join public.roles r on r.id = om.role_id
  where om.organization_id = p_org
    and om.user_id = p_user
  for update of om;

  if v_membership_id is null then
    raise exception 'INVITED_MEMBERSHIP_NOT_FOUND';
  end if;

  if v_status <> 'invited' then
    raise exception 'ALREADY_WORKSPACE_MEMBER' using errcode = 'P0001';
  end if;

  if v_old_role_id is distinct from v_new_role_id
     or v_old_portal_type is distinct from p_portal_type then
    update public.organization_memberships
    set role_id = v_new_role_id,
        portal_type = p_portal_type
    where id = v_membership_id;

    insert into public.audit_logs (
      organization_id,
      actor_user_id,
      action,
      entity_type,
      entity_id,
      old_value,
      new_value,
      reason
    )
    values (
      p_org,
      p_updated_by,
      'member.invite_updated',
      'organization_membership',
      v_membership_id::text,
      jsonb_build_object(
        'user_id', p_user,
        'role_key', v_old_role_key,
        'portal_type', v_old_portal_type,
        'status', 'invited'
      ),
      jsonb_build_object(
        'user_id', p_user,
        'role_key', v_role_key,
        'portal_type', p_portal_type,
        'status', 'invited'
      ),
      'Updated pending invitation role via invite-employee Edge Function'
    );
  end if;

  return v_membership_id;
end;
$$;

revoke all on function public.update_invited_membership_role(uuid, uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.update_invited_membership_role(uuid, uuid, text, text, uuid) to service_role;
