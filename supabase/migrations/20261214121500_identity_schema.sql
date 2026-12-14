-- Stage 2 (Module M2.1): Database foundation & identity schema
-- Note: RLS is enabled on every table with deny-by-default (policies are added in Stage 3).
-- Explicit REVOKE/GRANT ensures local Postgres matches online clixhora-dev ("auto-expose" OFF).

create extension if not exists pgcrypto with schema extensions;

-- Shared trigger helper to keep updated_at accurate on row updates.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. organizations
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  type text not null default 'standard'
    check (type in ('standard', 'agency', 'agency_client')),
  parent_organization_id uuid null
    references public.organizations(id) on delete restrict,
  status text not null default 'trialing'
    check (status in ('trialing', 'active', 'suspended', 'deactivated')),
  trial_ends_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.organizations is
  'Tenant workspaces (businesses, agencies, and agency client workspaces). parent_organization_id supports agency hierarchies.';

create index idx_organizations_parent_id
  on public.organizations (parent_organization_id)
  where parent_organization_id is not null;

create trigger trg_organizations_updated_at
  before update on public.organizations
  for each row
  execute function public.set_updated_at();

alter table public.organizations enable row level security;
revoke all on table public.organizations from anon, authenticated;
grant select, insert, update, delete on table public.organizations to authenticated;

-- ---------------------------------------------------------------------------
-- 2. profiles (1:1 mirror of auth.users metadata)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Public user profile details linked 1:1 to auth.users. Automatically created on user signup.';

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'avatar_url', '')), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, authenticated;
grant select, insert, update, delete on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 3. platform_users (Clixhora internal Super Admin staff)
-- ---------------------------------------------------------------------------
create table public.platform_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  platform_role text not null
    check (platform_role in ('owner', 'admin', 'support', 'finance', 'readonly')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.platform_users is
  'Clixhora internal platform staff allowed into the Super Admin portal. Never self-registered.';

create trigger trg_platform_users_updated_at
  before update on public.platform_users
  for each row
  execute function public.set_updated_at();

alter table public.platform_users enable row level security;
revoke all on table public.platform_users from anon, authenticated;
grant select on table public.platform_users to authenticated;

-- ---------------------------------------------------------------------------
-- 4. departments (organization-scoped)
-- ---------------------------------------------------------------------------
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null
    references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

comment on table public.departments is
  'Organizational departments inside a tenant workspace (e.g. Inside Sales, Field Sales).';

create trigger trg_departments_updated_at
  before update on public.departments
  for each row
  execute function public.set_updated_at();

alter table public.departments enable row level security;
revoke all on table public.departments from anon, authenticated;
grant select, insert, update, delete on table public.departments to authenticated;

-- ---------------------------------------------------------------------------
-- 5. teams (organization-scoped)
-- ---------------------------------------------------------------------------
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null
    references public.organizations(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name)
);

comment on table public.teams is
  'Sales or support teams inside a tenant workspace for team-level record scoping.';

create trigger trg_teams_updated_at
  before update on public.teams
  for each row
  execute function public.set_updated_at();

alter table public.teams enable row level security;
revoke all on table public.teams from anon, authenticated;
grant select, insert, update, delete on table public.teams to authenticated;

-- ---------------------------------------------------------------------------
-- 6. roles (organization-scoped)
-- ---------------------------------------------------------------------------
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null
    references public.organizations(id) on delete cascade,
  key text not null,
  name text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, key)
);

comment on table public.roles is
  'Roles defined per organization (system defaults like owner/admin/sales_executive plus custom roles later).';

create trigger trg_roles_updated_at
  before update on public.roles
  for each row
  execute function public.set_updated_at();

alter table public.roles enable row level security;
revoke all on table public.roles from anon, authenticated;
grant select, insert, update, delete on table public.roles to authenticated;

-- ---------------------------------------------------------------------------
-- 7. permissions (global permission catalog)
-- ---------------------------------------------------------------------------
create table public.permissions (
  code text primary key,
  description text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.permissions is
  'Global catalog of capability codes (e.g. leads.read, org.manage_members) assigned to roles.';

create trigger trg_permissions_updated_at
  before update on public.permissions
  for each row
  execute function public.set_updated_at();

alter table public.permissions enable row level security;
revoke all on table public.permissions from anon, authenticated;
grant select on table public.permissions to authenticated;

-- ---------------------------------------------------------------------------
-- 8. role_permissions
-- ---------------------------------------------------------------------------
create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  scope text not null default 'own'
    check (scope in ('own', 'team', 'department', 'organization')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (role_id, permission_code)
);

comment on table public.role_permissions is
  'Maps each organization role to permission codes with data visibility scope (own, team, department, organization).';

create trigger trg_role_permissions_updated_at
  before update on public.role_permissions
  for each row
  execute function public.set_updated_at();

alter table public.role_permissions enable row level security;
revoke all on table public.role_permissions from anon, authenticated;
grant select, insert, update, delete on table public.role_permissions to authenticated;

-- ---------------------------------------------------------------------------
-- 9. organization_memberships (user <-> organization link)
-- ---------------------------------------------------------------------------
create table public.organization_memberships (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null
    references public.organizations(id) on delete cascade,
  user_id uuid not null
    references auth.users(id) on delete cascade,
  role_id uuid not null
    references public.roles(id) on delete restrict,
  portal_type text not null
    check (portal_type in ('admin', 'employee')),
  status text not null default 'invited'
    check (status in ('invited', 'active', 'deactivated')),
  department_id uuid null
    references public.departments(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

comment on table public.organization_memberships is
  'Links a user to an organization with their assigned role, portal_type (admin/employee), and active/invited/deactivated status.';

create index idx_organization_memberships_org_status
  on public.organization_memberships (organization_id, status);

create index idx_organization_memberships_user_id
  on public.organization_memberships (user_id);

create trigger trg_organization_memberships_updated_at
  before update on public.organization_memberships
  for each row
  execute function public.set_updated_at();

alter table public.organization_memberships enable row level security;
revoke all on table public.organization_memberships from anon, authenticated;
grant select, insert, update, delete on table public.organization_memberships to authenticated;

-- ---------------------------------------------------------------------------
-- 10. team_members
-- ---------------------------------------------------------------------------
create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  membership_id uuid not null references public.organization_memberships(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (team_id, membership_id)
);

comment on table public.team_members is
  'Join table assigning organization memberships to one or more teams.';

create index idx_team_members_membership_id
  on public.team_members (membership_id);

create trigger trg_team_members_updated_at
  before update on public.team_members
  for each row
  execute function public.set_updated_at();

alter table public.team_members enable row level security;
revoke all on table public.team_members from anon, authenticated;
grant select, insert, update, delete on table public.team_members to authenticated;

-- ---------------------------------------------------------------------------
-- 11. audit_logs (append-only)
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid null
    references public.organizations(id) on delete set null,
  actor_user_id uuid null
    references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text null,
  old_value jsonb null,
  new_value jsonb null,
  reason text null,
  created_at timestamptz not null default now()
);

comment on table public.audit_logs is
  'Immutable append-only audit trail for security, membership, plan, and data changes. UPDATE and DELETE are blocked.';

create index idx_audit_logs_org_created_at
  on public.audit_logs (organization_id, created_at desc);

create index idx_audit_logs_actor_created_at
  on public.audit_logs (actor_user_id, created_at desc);

create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only: % is not permitted', tg_op;
end;
$$;

create trigger trg_audit_logs_append_only
  before update or delete on public.audit_logs
  for each row
  execute function public.prevent_audit_log_mutation();

alter table public.audit_logs enable row level security;
revoke all on table public.audit_logs from anon, authenticated;
grant select on table public.audit_logs to authenticated;
