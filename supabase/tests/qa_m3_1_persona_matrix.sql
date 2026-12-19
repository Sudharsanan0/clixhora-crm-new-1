begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(66);

-- ---------------------------------------------------------------------------
-- Fixtures for persona x table SELECT matrix
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'authenticated', 'authenticated', 'matrix-realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Matrix Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    'authenticated', 'authenticated', 'matrix-realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Matrix Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'authenticated', 'authenticated', 'matrix-academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Matrix Academy Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'ffffffff-ffff-4fff-8fff-fffffffffff1',
    'authenticated', 'authenticated', 'matrix-super-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Matrix Platform Admin"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values ('ffffffff-ffff-4fff-8fff-fffffffffff1', 'owner');

insert into public.departments (id, organization_id, name)
values
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1', '11111111-1111-4111-8111-111111111101', 'Matrix Realty Dept'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd2', '11111111-1111-4111-8111-111111111102', 'Matrix Academy Dept');

insert into public.teams (id, organization_id, name)
values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', '11111111-1111-4111-8111-111111111101', 'Matrix Realty Team'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', '11111111-1111-4111-8111-111111111102', 'Matrix Academy Team');

insert into public.roles (id, organization_id, key, name, is_system)
values
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', '11111111-1111-4111-8111-111111111101', 'matrix_custom_realty', 'Matrix Custom Realty', false),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', '11111111-1111-4111-8111-111111111102', 'matrix_custom_academy', 'Matrix Custom Academy', false);

insert into public.role_permissions (role_id, permission_code, scope)
values
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'leads.read', 'own'),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', 'leads.read', 'own');

insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status, department_id)
values
  (
    '99999999-9999-4999-8999-999999999901',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
  ),
  (
    '99999999-9999-4999-8999-999999999902',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
  ),
  (
    '99999999-9999-4999-8999-999999999903',
    '11111111-1111-4111-8111-111111111102',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'owner'),
    'admin', 'active', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
  );

insert into public.team_members (team_id, membership_id)
values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', '99999999-9999-4999-8999-999999999902'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', '99999999-9999-4999-8999-999999999903');

insert into public.audit_logs (id, organization_id, actor_user_id, action, entity_type, entity_id, reason)
values
  (
    '77777777-7777-4777-8777-777777777701',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'matrix.seed', 'organization', '11111111-1111-4111-8111-111111111101', 'Realty log'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '11111111-1111-4111-8111-111111111102',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'matrix.seed', 'organization', '11111111-1111-4111-8111-111111111102', 'Academy log'
  );

-- ---------------------------------------------------------------------------
-- 1. anon (all 11 tables denied with 42501)
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok($$ select count(*) from public.organizations $$, '42501', null, 'Matrix anon: organizations denied');
select throws_ok($$ select count(*) from public.profiles $$, '42501', null, 'Matrix anon: profiles denied');
select throws_ok($$ select count(*) from public.platform_users $$, '42501', null, 'Matrix anon: platform_users denied');
select throws_ok($$ select count(*) from public.departments $$, '42501', null, 'Matrix anon: departments denied');
select throws_ok($$ select count(*) from public.teams $$, '42501', null, 'Matrix anon: teams denied');
select throws_ok($$ select count(*) from public.team_members $$, '42501', null, 'Matrix anon: team_members denied');
select throws_ok($$ select count(*) from public.roles $$, '42501', null, 'Matrix anon: roles denied');
select throws_ok($$ select count(*) from public.role_permissions $$, '42501', null, 'Matrix anon: role_permissions denied');
select throws_ok($$ select count(*) from public.permissions $$, '42501', null, 'Matrix anon: permissions denied');
select throws_ok($$ select count(*) from public.organization_memberships $$, '42501', null, 'Matrix anon: organization_memberships denied');
select throws_ok($$ select count(*) from public.audit_logs $$, '42501', null, 'Matrix anon: audit_logs denied');

-- ---------------------------------------------------------------------------
-- 2. Realty employee
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2","role":"authenticated","aal":"aal1"}';

select is((select count(*)::int from public.organizations), 1, 'Matrix Realty employee: organizations = 1');
select is((select count(*)::int from public.profiles), 2, 'Matrix Realty employee: profiles = 2');
select is((select count(*)::int from public.platform_users), 0, 'Matrix Realty employee: platform_users = 0');
select is((select count(*)::int from public.departments), 1, 'Matrix Realty employee: departments = 1');
select is((select count(*)::int from public.teams), 1, 'Matrix Realty employee: teams = 1');
select is((select count(*)::int from public.team_members), 1, 'Matrix Realty employee: team_members = 1');
select is((select count(*)::int from public.roles), 6, 'Matrix Realty employee: roles = 6');
select is((select count(*)::int from public.role_permissions), 41, 'Matrix Realty employee: role_permissions = 41');
select is((select count(*)::int from public.permissions), 11, 'Matrix Realty employee: permissions = 11');
select is((select count(*)::int from public.organization_memberships), 2, 'Matrix Realty employee: organization_memberships = 2');
select is((select count(*)::int from public.audit_logs), 0, 'Matrix Realty employee: audit_logs = 0');

-- ---------------------------------------------------------------------------
-- 3. Realty admin
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';

select is((select count(*)::int from public.organizations), 1, 'Matrix Realty admin: organizations = 1');
select is((select count(*)::int from public.profiles), 2, 'Matrix Realty admin: profiles = 2');
select is((select count(*)::int from public.platform_users), 0, 'Matrix Realty admin: platform_users = 0');
select is((select count(*)::int from public.departments), 1, 'Matrix Realty admin: departments = 1');
select is((select count(*)::int from public.teams), 1, 'Matrix Realty admin: teams = 1');
select is((select count(*)::int from public.team_members), 1, 'Matrix Realty admin: team_members = 1');
select is((select count(*)::int from public.roles), 6, 'Matrix Realty admin: roles = 6');
select is((select count(*)::int from public.role_permissions), 41, 'Matrix Realty admin: role_permissions = 41');
select is((select count(*)::int from public.permissions), 11, 'Matrix Realty admin: permissions = 11');
select is((select count(*)::int from public.organization_memberships), 2, 'Matrix Realty admin: organization_memberships = 2');
select is((select count(*)::int from public.audit_logs), 1, 'Matrix Realty admin: audit_logs = 1');

-- ---------------------------------------------------------------------------
-- 4. Academy admin
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1","role":"authenticated","aal":"aal1"}';

select is((select count(*)::int from public.organizations), 1, 'Matrix Academy admin: organizations = 1');
select is((select count(*)::int from public.profiles), 1, 'Matrix Academy admin: profiles = 1');
select is((select count(*)::int from public.platform_users), 0, 'Matrix Academy admin: platform_users = 0');
select is((select count(*)::int from public.departments), 1, 'Matrix Academy admin: departments = 1');
select is((select count(*)::int from public.teams), 1, 'Matrix Academy admin: teams = 1');
select is((select count(*)::int from public.team_members), 1, 'Matrix Academy admin: team_members = 1');
select is((select count(*)::int from public.roles), 6, 'Matrix Academy admin: roles = 6');
select is((select count(*)::int from public.role_permissions), 41, 'Matrix Academy admin: role_permissions = 41');
select is((select count(*)::int from public.permissions), 11, 'Matrix Academy admin: permissions = 11');
select is((select count(*)::int from public.organization_memberships), 1, 'Matrix Academy admin: organization_memberships = 1');
select is((select count(*)::int from public.audit_logs), 1, 'Matrix Academy admin: audit_logs = 1');

-- ---------------------------------------------------------------------------
-- 5. Platform admin (aal1)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal1"}';

select is((select count(*)::int from public.organizations), 0, 'Matrix Platform aal1: organizations = 0');
select is((select count(*)::int from public.profiles), 1, 'Matrix Platform aal1: profiles = 1');
select is((select count(*)::int from public.platform_users), 0, 'Matrix Platform aal1: platform_users = 0');
select is((select count(*)::int from public.departments), 0, 'Matrix Platform aal1: departments = 0');
select is((select count(*)::int from public.teams), 0, 'Matrix Platform aal1: teams = 0');
select is((select count(*)::int from public.team_members), 0, 'Matrix Platform aal1: team_members = 0');
select is((select count(*)::int from public.roles), 0, 'Matrix Platform aal1: roles = 0');
select is((select count(*)::int from public.role_permissions), 0, 'Matrix Platform aal1: role_permissions = 0');
select is((select count(*)::int from public.permissions), 11, 'Matrix Platform aal1: permissions = 11');
select is((select count(*)::int from public.organization_memberships), 0, 'Matrix Platform aal1: organization_memberships = 0');
select is((select count(*)::int from public.audit_logs), 0, 'Matrix Platform aal1: audit_logs = 0');

-- ---------------------------------------------------------------------------
-- 6. Platform admin (aal2)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal2"}';

select is((select count(*)::int from public.organizations), 2, 'Matrix Platform aal2: organizations = 2');
select is((select count(*)::int from public.profiles), 4, 'Matrix Platform aal2: profiles = 4');
select is((select count(*)::int from public.platform_users), 1, 'Matrix Platform aal2: platform_users = 1');
select is((select count(*)::int from public.departments), 2, 'Matrix Platform aal2: departments = 2');
select is((select count(*)::int from public.teams), 2, 'Matrix Platform aal2: teams = 2');
select is((select count(*)::int from public.team_members), 2, 'Matrix Platform aal2: team_members = 2');
select is((select count(*)::int from public.roles), 12, 'Matrix Platform aal2: roles = 12');
select is((select count(*)::int from public.role_permissions), 82, 'Matrix Platform aal2: role_permissions = 82');
select is((select count(*)::int from public.permissions), 11, 'Matrix Platform aal2: permissions = 11');
select is((select count(*)::int from public.organization_memberships), 3, 'Matrix Platform aal2: organization_memberships = 3');
select is((select count(*)::int from public.audit_logs), 2, 'Matrix Platform aal2: audit_logs = 2');

reset role;

select * from finish();
rollback;
