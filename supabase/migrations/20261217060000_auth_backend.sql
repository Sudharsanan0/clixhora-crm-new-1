-- Stage 3A Part 2 (Module M3.2 backend): Org sign-up, portal access, invite activation
-- SECURITY-CRITICAL:
-- - All RPC functions use SECURITY DEFINER + `set search_path = ''` + fully qualified names.
-- - Execute is revoked from `public` and `anon`, and granted only to `authenticated`.

-- ---------------------------------------------------------------------------
-- 1. Ensure the global permissions catalog exists even before/without seed.sql
--    (Online pushes apply migrations only; create_organization_with_owner needs
--     these capability codes to exist in public.permissions.)
-- ---------------------------------------------------------------------------
insert into public.permissions (code, description)
values
  ('leads.read', 'View leads within allowed record scope'),
  ('leads.write', 'Create and update leads within allowed record scope'),
  ('leads.assign', 'Assign or reassign leads to team members'),
  ('leads.export', 'Export lead lists to CSV'),
  ('contacts.read', 'View contacts within allowed record scope'),
  ('contacts.write', 'Create and update contacts within allowed record scope'),
  ('tasks.read', 'View tasks and follow-ups within allowed record scope'),
  ('tasks.write', 'Create, update, and complete tasks within allowed record scope'),
  ('org.manage_members', 'Invite, activate, deactivate, and assign roles to members'),
  ('org.settings', 'Manage workspace settings, teams, and departments'),
  ('audit.read', 'Read organization audit log entries')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Refine self-update guard so direct `authenticated` updates still cannot
--    change own role_id/portal_type/status, while SECURITY DEFINER functions
--    like activate_my_invitation() can transition invited -> active safely.
-- ---------------------------------------------------------------------------
create or replace function public.guard_membership_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_id is distinct from old.organization_id
     or new.user_id is distinct from old.user_id then
    raise exception 'Cannot change organization_id or user_id on an existing membership';
  end if;

  if current_user = 'authenticated'
     and auth.uid() is not null
     and old.user_id = auth.uid() then
    if new.role_id is distinct from old.role_id
       or new.portal_type is distinct from old.portal_type
       or new.status is distinct from old.status then
      raise exception 'Forbidden: users cannot modify their own role_id, portal_type, or status';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_membership_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. create_organization_with_owner(p_name text)
--    Creates a new trialing organization (14-day trial), seeds its 5 system roles
--    and role_permissions, creates the active owner membership, and writes an
--    audit log entry in one atomic transaction.
-- ---------------------------------------------------------------------------
create or replace function public.create_organization_with_owner(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_name text := btrim(coalesce(p_name, ''));
  v_base_slug text;
  v_slug text;
  v_org_id uuid;
  v_owner_role_id uuid;
  v_trial_ends_at timestamptz := now() + interval '14 days';
begin
  if v_user_id is null then
    raise exception 'Authentication required to create an organization';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'Organization name must be between 2 and 120 characters';
  end if;

  -- Serialize concurrent sign-up calls from the same user within this transaction.
  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if exists (
    select 1
    from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.user_id = v_user_id
      and r.key = 'owner'
      and om.status <> 'deactivated'
  ) then
    raise exception 'Forbidden: caller already owns an organization';
  end if;

  v_base_slug := trim(both '-' from regexp_replace(lower(v_name), '[^a-z0-9]+', '-', 'g'));
  if v_base_slug = '' then
    v_base_slug := 'org';
  end if;

  v_slug := v_base_slug;
  while exists (select 1 from public.organizations o where o.slug = v_slug) loop
    v_slug := v_base_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);
  end loop;

  insert into public.organizations (name, slug, type, status, trial_ends_at)
  values (v_name, v_slug, 'standard', 'trialing', v_trial_ends_at)
  returning id into v_org_id;

  -- Create the 5 default system roles for this workspace.
  insert into public.roles (organization_id, key, name, is_system)
  values
    (v_org_id, 'owner', 'Owner', true),
    (v_org_id, 'admin', 'Admin', true),
    (v_org_id, 'manager', 'Manager', true),
    (v_org_id, 'sales_executive', 'Sales Executive', true),
    (v_org_id, 'viewer', 'Viewer', true);

  -- Owner & Admin: full organization-wide permissions.
  insert into public.role_permissions (role_id, permission_code, scope)
  select r.id, p.code, 'organization'
  from public.roles r
  cross join public.permissions p
  where r.organization_id = v_org_id
    and r.key in ('owner', 'admin');

  -- Manager: team-scoped CRM operations.
  insert into public.role_permissions (role_id, permission_code, scope)
  select r.id, m.permission_code, m.scope
  from public.roles r
  join (
    values
      ('leads.read', 'team'),
      ('leads.write', 'team'),
      ('leads.assign', 'team'),
      ('leads.export', 'team'),
      ('contacts.read', 'team'),
      ('contacts.write', 'team'),
      ('tasks.read', 'team'),
      ('tasks.write', 'team'),
      ('audit.read', 'team')
  ) as m(permission_code, scope) on true
  where r.organization_id = v_org_id
    and r.key = 'manager';

  -- Sales Executive: own-record CRM operations.
  insert into public.role_permissions (role_id, permission_code, scope)
  select r.id, m.permission_code, m.scope
  from public.roles r
  join (
    values
      ('leads.read', 'own'),
      ('leads.write', 'own'),
      ('contacts.read', 'own'),
      ('contacts.write', 'own'),
      ('tasks.read', 'own'),
      ('tasks.write', 'own')
  ) as m(permission_code, scope) on true
  where r.organization_id = v_org_id
    and r.key = 'sales_executive';

  -- Viewer: read-only access across organization.
  insert into public.role_permissions (role_id, permission_code, scope)
  select r.id, m.permission_code, m.scope
  from public.roles r
  join (
    values
      ('leads.read', 'organization'),
      ('contacts.read', 'organization'),
      ('tasks.read', 'organization')
  ) as m(permission_code, scope) on true
  where r.organization_id = v_org_id
    and r.key = 'viewer';

  select r.id
  into v_owner_role_id
  from public.roles r
  where r.organization_id = v_org_id
    and r.key = 'owner';

  insert into public.organization_memberships (
    organization_id,
    user_id,
    role_id,
    portal_type,
    status
  )
  values (
    v_org_id,
    v_user_id,
    v_owner_role_id,
    'admin',
    'active'
  );

  perform public.log_audit(
    v_org_id,
    'organization.created',
    'organization',
    v_org_id::text,
    null,
    jsonb_build_object(
      'name', v_name,
      'slug', v_slug,
      'status', 'trialing',
      'trial_ends_at', v_trial_ends_at
    ),
    'Workspace created via organization sign-up'
  );

  return v_org_id;
end;
$$;

revoke all on function public.create_organization_with_owner(text) from public, anon;
grant execute on function public.create_organization_with_owner(text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. my_portal_access()
--    Returns which portals the authenticated caller can access:
--    { is_platform_user: bool, organizations: [{ id, name, status, portal_type, role_key }] }
--    Only `active` memberships are included in `organizations`.
-- ---------------------------------------------------------------------------
create or replace function public.my_portal_access()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'is_platform_user',
    (
      auth.uid() is not null
      and exists (
        select 1
        from public.platform_users pu
        where pu.user_id = auth.uid()
      )
    ),
    'organizations',
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', o.id,
            'name', o.name,
            'status', o.status,
            'portal_type', om.portal_type,
            'role_key', r.key
          )
          order by o.created_at asc, o.name asc
        )
        from public.organization_memberships om
        join public.organizations o on o.id = om.organization_id
        join public.roles r on r.id = om.role_id
        where auth.uid() is not null
          and om.user_id = auth.uid()
          and om.status = 'active'
      ),
      '[]'::jsonb
    )
  );
$$;

revoke all on function public.my_portal_access() from public, anon;
grant execute on function public.my_portal_access() to authenticated;

-- ---------------------------------------------------------------------------
-- 5. activate_my_invitation()
--    Activates the caller's `invited` organization membership(s) after they
--    accept their email invitation and set a password. Never reactivates
--    `deactivated` memberships.
-- ---------------------------------------------------------------------------
create or replace function public.activate_my_invitation()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_row record;
  v_org_ids uuid[] := array[]::uuid[];
begin
  if v_user_id is null then
    raise exception 'Authentication required to activate an invitation';
  end if;

  for v_row in
    update public.organization_memberships om
    set status = 'active'
    where om.user_id = v_user_id
      and om.status = 'invited'
    returning om.id, om.organization_id
  loop
    v_org_ids := array_append(v_org_ids, v_row.organization_id);

    perform public.log_audit(
      v_row.organization_id,
      'member.invitation_accepted',
      'organization_membership',
      v_row.id::text,
      jsonb_build_object('status', 'invited'),
      jsonb_build_object('status', 'active'),
      'Invited user accepted invitation'
    );
  end loop;

  return jsonb_build_object(
    'activated_count', coalesce(array_length(v_org_ids, 1), 0),
    'organization_ids', to_jsonb(v_org_ids)
  );
end;
$$;

revoke all on function public.activate_my_invitation() from public, anon;
grant execute on function public.activate_my_invitation() to authenticated;
