-- Stage 3A Part 2 QA Hardening:
-- - Defense-in-depth privilege revocations on profiles & organization_memberships
-- - DB-level role <-> portal_type consistency trigger on organization_memberships
-- - Service-role-only helpers: find_auth_user_id_by_email & atomic create_invited_membership

-- ---------------------------------------------------------------------------
-- 1. Defense-in-depth: revoke unused write privileges from authenticated
-- ---------------------------------------------------------------------------
revoke insert, delete on table public.profiles from authenticated;
revoke delete on table public.organization_memberships from authenticated;

-- ---------------------------------------------------------------------------
-- 2. Database trigger enforcing role <-> portal_type consistency
--    - portal_type = 'admin' is ONLY allowed for role keys ('owner', 'admin')
--    - all other roles MUST use portal_type = 'employee'
--    Runs AFTER INSERT OR UPDATE so UNIQUE (organization_id, user_id) checks
--    still report 23505 cleanly before trigger validation.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_membership_role_portal()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text;
begin
  select r.key
  into v_role_key
  from public.roles r
  where r.id = new.role_id
    and r.organization_id = new.organization_id;

  if v_role_key is null then
    raise exception 'Role % does not belong to organization %', new.role_id, new.organization_id;
  end if;

  if v_role_key in ('owner', 'admin') then
    if new.portal_type <> 'admin' then
      raise exception 'Role % requires portal_type admin', v_role_key;
    end if;
  else
    if new.portal_type <> 'employee' then
      raise exception 'Role % requires portal_type employee', v_role_key;
    end if;
  end if;

  return null;
end;
$$;

revoke all on function public.enforce_membership_role_portal() from public, anon, authenticated, service_role;

create trigger trg_organization_memberships_role_portal
  after insert or update on public.organization_memberships
  for each row
  execute function public.enforce_membership_role_portal();

-- ---------------------------------------------------------------------------
-- 3. Service-role-only helper: look up auth.users.id safely by email
-- ---------------------------------------------------------------------------
create or replace function public.find_auth_user_id_by_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id
  from auth.users u
  where lower(u.email) = lower(btrim(coalesce(p_email, '')))
    and u.deleted_at is null
  order by u.created_at asc
  limit 1;
$$;

revoke all on function public.find_auth_user_id_by_email(text) from public, anon, authenticated;
grant execute on function public.find_auth_user_id_by_email(text) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Service-role-only atomic invite helper: creates/re-invites membership
--    AND records the audit log in one transaction.
-- ---------------------------------------------------------------------------
create or replace function public.create_invited_membership(
  p_org uuid,
  p_user uuid,
  p_role_key text,
  p_portal_type text,
  p_invited_by uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role_key text := btrim(coalesce(p_role_key, ''));
  v_role_id uuid;
  v_existing_id uuid;
  v_existing_status text;
  v_membership_id uuid;
  v_old_value jsonb := null;
begin
  if p_org is null or p_user is null or p_invited_by is null then
    raise exception 'Organization, target user, and inviter are required';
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
  into v_role_id
  from public.roles r
  where r.organization_id = p_org
    and r.key = v_role_key;

  if v_role_id is null then
    raise exception 'Role not found in target organization';
  end if;

  select om.id, om.status
  into v_existing_id, v_existing_status
  from public.organization_memberships om
  where om.organization_id = p_org
    and om.user_id = p_user
  for update;

  if v_existing_id is not null then
    if v_existing_status <> 'deactivated' then
      raise exception 'ALREADY_WORKSPACE_MEMBER' using errcode = 'P0001';
    end if;

    v_old_value := jsonb_build_object('status', v_existing_status);

    update public.organization_memberships
    set role_id = v_role_id,
        portal_type = p_portal_type,
        status = 'invited'
    where id = v_existing_id
    returning id into v_membership_id;
  else
    insert into public.organization_memberships (
      organization_id,
      user_id,
      role_id,
      portal_type,
      status
    )
    values (
      p_org,
      p_user,
      v_role_id,
      p_portal_type,
      'invited'
    )
    returning id into v_membership_id;
  end if;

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
    p_invited_by,
    'member.invited',
    'organization_membership',
    v_membership_id::text,
    v_old_value,
    jsonb_build_object(
      'user_id', p_user,
      'role_key', v_role_key,
      'portal_type', p_portal_type,
      'status', 'invited'
    ),
    'Invited via invite-employee Edge Function'
  );

  return v_membership_id;
end;
$$;

revoke all on function public.create_invited_membership(uuid, uuid, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_invited_membership(uuid, uuid, text, text, uuid) to service_role;
