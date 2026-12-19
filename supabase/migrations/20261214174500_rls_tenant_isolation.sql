-- Stage 3A Part 1 (Module M3.1): RLS helper functions & tenant isolation policies
-- SECURITY-CRITICAL:
-- - All helper functions use SECURITY DEFINER + `set search_path = ''` + fully qualified names.
-- - Execute is revoked from `public` and `anon`, and granted only to `authenticated`.
-- - Never use `USING (true)` on tenant tables. Never grant anything to `anon`.

-- Lock down Stage 2 trigger functions so `anon` cannot execute any function in `public`.
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.prevent_audit_log_mutation() from public, anon, authenticated;

-- Defense-in-depth: revoke unused table write grants where no RLS write policy permits them.
revoke insert, delete on table public.profiles from authenticated;
revoke delete on table public.organization_memberships from authenticated;

-- ---------------------------------------------------------------------------
-- 1. Helper functions
-- ---------------------------------------------------------------------------

-- Returns true only when the caller is in platform_users AND has an MFA-verified session (aal2).
-- Note for Stage 4: before enabling Super Admin UI writes, enforce platform_role checks
-- (e.g. restricting 'readonly' / 'support' from write policies on organizations/plans).
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    and exists (
      select 1
      from public.platform_users pu
      where pu.user_id = auth.uid()
    );
$$;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

-- Returns true when the caller has an active membership in `org`.
create or replace function public.is_member(org uuid)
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
      where om.organization_id = org
        and om.user_id = auth.uid()
        and om.status = 'active'
    );
$$;

revoke all on function public.is_member(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;

-- Returns true when the caller is an active admin (owner or admin role, portal_type = 'admin') in `org`.
create or replace function public.is_org_admin(org uuid)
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
        and om.portal_type = 'admin'
        and r.organization_id = org
        and r.key in ('owner', 'admin')
    );
$$;

revoke all on function public.is_org_admin(uuid) from public, anon;
grant execute on function public.is_org_admin(uuid) to authenticated;

-- Returns true when the caller's active membership in `org` includes permission `code`.
create or replace function public.has_permission(org uuid, code text)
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
      join public.role_permissions rp on rp.role_id = r.id
      where om.organization_id = org
        and om.user_id = auth.uid()
        and om.status = 'active'
        and r.organization_id = org
        and rp.permission_code = code
    );
$$;

revoke all on function public.has_permission(uuid, text) from public, anon;
grant execute on function public.has_permission(uuid, text) to authenticated;

-- Returns the set of organization IDs where the caller has an active membership.
create or replace function public.current_user_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select om.organization_id
  from public.organization_memberships om
  where auth.uid() is not null
    and om.user_id = auth.uid()
    and om.status = 'active';
$$;

revoke all on function public.current_user_org_ids() from public, anon;
grant execute on function public.current_user_org_ids() to authenticated;

-- Writes an append-only audit log entry recording auth.uid() as actor_user_id.
create or replace function public.log_audit(
  p_org uuid,
  p_action text,
  p_entity_type text,
  p_entity_id text default null,
  p_old jsonb default null,
  p_new jsonb default null,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := auth.uid();
  v_audit_id uuid;
begin
  if v_actor_id is null then
    raise exception 'Authentication required to write audit logs';
  end if;

  if p_org is null then
    if not public.is_platform_admin() then
      raise exception 'Forbidden: platform admin required for platform-wide audit logs';
    end if;
  else
    if not (public.is_member(p_org) or public.is_platform_admin()) then
      raise exception 'Forbidden: caller cannot write audit logs for another organization';
    end if;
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
    v_actor_id,
    p_action,
    p_entity_type,
    p_entity_id,
    p_old,
    p_new,
    p_reason
  )
  returning id into v_audit_id;

  return v_audit_id;
end;
$$;

revoke all on function public.log_audit(uuid, text, text, text, jsonb, jsonb, text) from public, anon;
grant execute on function public.log_audit(uuid, text, text, text, jsonb, jsonb, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Trigger guard: prevent self-escalation on organization_memberships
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

  if auth.uid() is not null and old.user_id = auth.uid() then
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

create trigger trg_organization_memberships_guard_self_update
  before update on public.organization_memberships
  for each row
  execute function public.guard_membership_update();

-- ---------------------------------------------------------------------------
-- 3. RLS Policies (explicit per action, zero USING (true) on tenant tables)
-- ---------------------------------------------------------------------------

-- organizations
create policy organizations_select_member_or_platform_admin
  on public.organizations
  for select
  to authenticated
  using (public.is_member(id) or public.is_platform_admin());

create policy organizations_insert_platform_admin
  on public.organizations
  for insert
  to authenticated
  with check (public.is_platform_admin());

create policy organizations_update_platform_admin
  on public.organizations
  for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy organizations_delete_platform_admin
  on public.organizations
  for delete
  to authenticated
  using (public.is_platform_admin());

-- profiles
create policy profiles_select_own_or_shared_active_org
  on public.profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1
      from public.organization_memberships om
      where om.user_id = profiles.id
        and om.status = 'active'
        and om.organization_id in (select public.current_user_org_ids())
    )
  );

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- platform_users (read-only for MFA-verified platform admins; no self-insert/update/delete)
create policy platform_users_select_platform_admin
  on public.platform_users
  for select
  to authenticated
  using (public.is_platform_admin());

-- organization_memberships (no DELETE; deactivate via status instead)
create policy memberships_select_member_or_platform_admin
  on public.organization_memberships
  for select
  to authenticated
  using (public.is_member(organization_id) or public.is_platform_admin());

create policy memberships_insert_org_admin
  on public.organization_memberships
  for insert
  to authenticated
  with check (
    public.is_org_admin(organization_id)
    and exists (
      select 1
      from public.roles r
      where r.id = role_id
        and r.organization_id = organization_memberships.organization_id
    )
    and (
      department_id is null
      or exists (
        select 1
        from public.departments d
        where d.id = department_id
          and d.organization_id = organization_memberships.organization_id
      )
    )
  );

create policy memberships_update_org_admin
  on public.organization_memberships
  for update
  to authenticated
  using (public.is_org_admin(organization_id))
  with check (
    public.is_org_admin(organization_id)
    and exists (
      select 1
      from public.roles r
      where r.id = role_id
        and r.organization_id = organization_memberships.organization_id
    )
    and (
      department_id is null
      or exists (
        select 1
        from public.departments d
        where d.id = department_id
          and d.organization_id = organization_memberships.organization_id
      )
    )
  );

-- roles (members read; org admins manage non-system roles only)
create policy roles_select_member_or_platform_admin
  on public.roles
  for select
  to authenticated
  using (public.is_member(organization_id) or public.is_platform_admin());

create policy roles_insert_org_admin_custom
  on public.roles
  for insert
  to authenticated
  with check (
    public.is_org_admin(organization_id)
    and not is_system
  );

create policy roles_update_org_admin_custom
  on public.roles
  for update
  to authenticated
  using (
    public.is_org_admin(organization_id)
    and not is_system
  )
  with check (
    public.is_org_admin(organization_id)
    and not is_system
  );

create policy roles_delete_org_admin_custom
  on public.roles
  for delete
  to authenticated
  using (
    public.is_org_admin(organization_id)
    and not is_system
  );

-- role_permissions (members read; org admins manage non-system roles only)
create policy role_permissions_select_member_or_platform_admin
  on public.role_permissions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.roles r
      where r.id = role_permissions.role_id
        and (public.is_member(r.organization_id) or public.is_platform_admin())
    )
  );

create policy role_permissions_insert_org_admin_custom
  on public.role_permissions
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.roles r
      where r.id = role_permissions.role_id
        and public.is_org_admin(r.organization_id)
        and not r.is_system
    )
  );

create policy role_permissions_update_org_admin_custom
  on public.role_permissions
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.roles r
      where r.id = role_permissions.role_id
        and public.is_org_admin(r.organization_id)
        and not r.is_system
    )
  )
  with check (
    exists (
      select 1
      from public.roles r
      where r.id = role_permissions.role_id
        and public.is_org_admin(r.organization_id)
        and not r.is_system
    )
  );

create policy role_permissions_delete_org_admin_custom
  on public.role_permissions
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.roles r
      where r.id = role_permissions.role_id
        and public.is_org_admin(r.organization_id)
        and not r.is_system
    )
  );

-- permissions (global read-only catalogue for authenticated users)
create policy permissions_select_authenticated
  on public.permissions
  for select
  to authenticated
  using (auth.uid() is not null);

-- departments
create policy departments_select_member_or_platform_admin
  on public.departments
  for select
  to authenticated
  using (public.is_member(organization_id) or public.is_platform_admin());

create policy departments_insert_org_admin
  on public.departments
  for insert
  to authenticated
  with check (public.is_org_admin(organization_id));

create policy departments_update_org_admin
  on public.departments
  for update
  to authenticated
  using (public.is_org_admin(organization_id))
  with check (public.is_org_admin(organization_id));

create policy departments_delete_org_admin
  on public.departments
  for delete
  to authenticated
  using (public.is_org_admin(organization_id));

-- teams
create policy teams_select_member_or_platform_admin
  on public.teams
  for select
  to authenticated
  using (public.is_member(organization_id) or public.is_platform_admin());

create policy teams_insert_org_admin
  on public.teams
  for insert
  to authenticated
  with check (public.is_org_admin(organization_id));

create policy teams_update_org_admin
  on public.teams
  for update
  to authenticated
  using (public.is_org_admin(organization_id))
  with check (public.is_org_admin(organization_id));

create policy teams_delete_org_admin
  on public.teams
  for delete
  to authenticated
  using (public.is_org_admin(organization_id));

-- team_members
create policy team_members_select_member_or_platform_admin
  on public.team_members
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.teams t
      where t.id = team_members.team_id
        and (public.is_member(t.organization_id) or public.is_platform_admin())
    )
  );

create policy team_members_insert_org_admin
  on public.team_members
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.teams t
      join public.organization_memberships om on om.id = team_members.membership_id
      where t.id = team_members.team_id
        and om.organization_id = t.organization_id
        and public.is_org_admin(t.organization_id)
    )
  );

create policy team_members_update_org_admin
  on public.team_members
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.teams t
      where t.id = team_members.team_id
        and public.is_org_admin(t.organization_id)
    )
  )
  with check (
    exists (
      select 1
      from public.teams t
      join public.organization_memberships om on om.id = team_members.membership_id
      where t.id = team_members.team_id
        and om.organization_id = t.organization_id
        and public.is_org_admin(t.organization_id)
    )
  );

create policy team_members_delete_org_admin
  on public.team_members
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.teams t
      where t.id = team_members.team_id
        and public.is_org_admin(t.organization_id)
    )
  );

-- audit_logs (read-only via SELECT; inserts only through log_audit() SECURITY DEFINER)
create policy audit_logs_select_org_admin_or_platform_admin
  on public.audit_logs
  for select
  to authenticated
  using (
    (organization_id is not null and public.is_org_admin(organization_id))
    or public.is_platform_admin()
  );
