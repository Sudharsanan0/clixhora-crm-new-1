-- Fake seed data for local development only (no real client data, no auth users yet).

-- 1. Two sample organizations
insert into public.organizations (id, name, slug, type, status, trial_ends_at)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'Test Realty',
    'test-realty',
    'standard',
    'active',
    null
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Test Academy',
    'test-academy',
    'standard',
    'trialing',
    now() + interval '14 days'
  )
on conflict (slug) do nothing;

-- 2. Global permissions catalog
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

-- 3. Five system roles per organization
insert into public.roles (organization_id, key, name, is_system)
select
  org.id,
  r.key,
  r.name,
  true
from public.organizations org
cross join (
  values
    ('owner', 'Owner'),
    ('admin', 'Admin'),
    ('manager', 'Manager'),
    ('sales_executive', 'Sales Executive'),
    ('viewer', 'Viewer')
) as r(key, name)
on conflict (organization_id, key) do nothing;

-- 4. Role -> permission mappings with sensible scopes
-- Owner & Admin: full organization-wide permissions
insert into public.role_permissions (role_id, permission_code, scope)
select
  roles.id,
  perms.code,
  'organization'
from public.roles
cross join public.permissions as perms
where roles.key in ('owner', 'admin')
on conflict (role_id, permission_code) do nothing;

-- Manager: team-scoped CRM operations
insert into public.role_permissions (role_id, permission_code, scope)
select
  roles.id,
  m.permission_code,
  m.scope
from public.roles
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
where roles.key = 'manager'
on conflict (role_id, permission_code) do nothing;

-- Sales Executive: own-record CRM operations
insert into public.role_permissions (role_id, permission_code, scope)
select
  roles.id,
  m.permission_code,
  m.scope
from public.roles
join (
  values
    ('leads.read', 'own'),
    ('leads.write', 'own'),
    ('contacts.read', 'own'),
    ('contacts.write', 'own'),
    ('tasks.read', 'own'),
    ('tasks.write', 'own')
) as m(permission_code, scope) on true
where roles.key = 'sales_executive'
on conflict (role_id, permission_code) do nothing;

-- Viewer: read-only access across organization
insert into public.role_permissions (role_id, permission_code, scope)
select
  roles.id,
  m.permission_code,
  m.scope
from public.roles
join (
  values
    ('leads.read', 'organization'),
    ('contacts.read', 'organization'),
    ('tasks.read', 'organization')
) as m(permission_code, scope) on true
where roles.key = 'viewer'
on conflict (role_id, permission_code) do nothing;
