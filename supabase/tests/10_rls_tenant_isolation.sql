begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(38);

-- Test fixtures (all rolled back at the end of this transaction)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'authenticated', 'authenticated', 'realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    'authenticated', 'authenticated', 'realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'authenticated', 'authenticated', 'academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Academy Admin"}'::jsonb, now(), now()
  );

-- Seeded org IDs from supabase/seed.sql:
-- Test Realty  = 11111111-1111-4111-8111-111111111101
-- Test Academy = 11111111-1111-4111-8111-111111111102

insert into public.departments (id, organization_id, name)
values
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1', '11111111-1111-4111-8111-111111111101', 'Realty Sales'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd2', '11111111-1111-4111-8111-111111111102', 'Academy Admissions');

insert into public.teams (id, organization_id, name)
values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', '11111111-1111-4111-8111-111111111101', 'Realty North'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', '11111111-1111-4111-8111-111111111102', 'Academy West');

insert into public.roles (id, organization_id, key, name, is_system)
values
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', '11111111-1111-4111-8111-111111111101', 'custom_realty', 'Custom Realty Role', false),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', '11111111-1111-4111-8111-111111111102', 'custom_academy', 'Custom Academy Role', false);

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
    'org.seeded', 'organization', '11111111-1111-4111-8111-111111111101', 'Test Realty audit row'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '11111111-1111-4111-8111-111111111102',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'org.seeded', 'organization', '11111111-1111-4111-8111-111111111102', 'Test Academy audit row'
  );

-- Act as Test Realty Admin (authenticated, aal1)
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';

-- 1. organizations: Test Realty visible, Test Academy hidden and unmodifiable
select is(
  (select array_agg(id) from public.organizations),
  array['11111111-1111-4111-8111-111111111101'::uuid],
  'Test Realty user only sees Test Realty in organizations'
);
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Rogue Org', 'rogue-org') $$,
  '42501', null, 'Test Realty admin cannot INSERT into organizations'
);
select is_empty(
  $$ update public.organizations set name = 'Hacked' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy organization'
);
-- Changed 2026-12-28 per senior decision: organizations DELETE revoked from anon/authenticated (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111102' $$,
  '42501', null, 'Test Realty user cannot DELETE Test Academy organization'
);

-- 2. profiles: sees own + Realty Rep (shared active org), NOT Academy Admin
select is(
  (select count(*)::int from public.profiles where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1'),
  0,
  'Test Realty user cannot SELECT Test Academy profile'
);
select is(
  (select count(*)::int from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'),
  1,
  'Test Realty user can SELECT active teammate profile'
);
select is_empty(
  $$ update public.profiles set full_name = 'Hacked' where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy profile'
);
select is_empty(
  $$ update public.profiles set full_name = 'Hacked Rep' where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2' returning 1 $$,
  'Test Realty admin cannot UPDATE another user profile'
);

-- 3. departments: Test Academy hidden & protected
select is(
  (select count(*)::int from public.departments where organization_id = '11111111-1111-4111-8111-111111111102'),
  0,
  'Test Realty user cannot SELECT Test Academy departments'
);
select throws_ok(
  $$ insert into public.departments (organization_id, name) values ('11111111-1111-4111-8111-111111111102', 'Hacked Dept') $$,
  '42501', null, 'Test Realty admin cannot INSERT into Test Academy departments'
);
select is_empty(
  $$ update public.departments set name = 'Hacked' where id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy department'
);
select is_empty(
  $$ delete from public.departments where id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2' returning 1 $$,
  'Test Realty user cannot DELETE Test Academy department'
);

-- 4. teams: Test Academy hidden & protected
select is(
  (select count(*)::int from public.teams where organization_id = '11111111-1111-4111-8111-111111111102'),
  0,
  'Test Realty user cannot SELECT Test Academy teams'
);
select throws_ok(
  $$ insert into public.teams (organization_id, name) values ('11111111-1111-4111-8111-111111111102', 'Hacked Team') $$,
  '42501', null, 'Test Realty admin cannot INSERT into Test Academy teams'
);
select is_empty(
  $$ update public.teams set name = 'Hacked' where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy team'
);
select is_empty(
  $$ delete from public.teams where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2' returning 1 $$,
  'Test Realty user cannot DELETE Test Academy team'
);

-- 5. team_members: Test Academy hidden & protected
select is(
  (select count(*)::int from public.team_members where team_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2'),
  0,
  'Test Realty user cannot SELECT Test Academy team_members'
);
select throws_ok(
  $$ insert into public.team_members (team_id, membership_id) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', '99999999-9999-4999-8999-999999999902') $$,
  '42501', null, 'Test Realty admin cannot INSERT into Test Academy team_members'
);
select is_empty(
  $$ update public.team_members set updated_at = now() where team_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy team_members'
);
select is_empty(
  $$ delete from public.team_members where team_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2' returning 1 $$,
  'Test Realty user cannot DELETE Test Academy team_members'
);

-- 6. roles: Test Academy hidden & protected; Realty system roles protected
select is(
  (select count(*)::int from public.roles where organization_id = '11111111-1111-4111-8111-111111111102'),
  0,
  'Test Realty user cannot SELECT Test Academy roles'
);
select throws_ok(
  $$ insert into public.roles (organization_id, key, name, is_system) values ('11111111-1111-4111-8111-111111111102', 'rogue', 'Rogue', false) $$,
  '42501', null, 'Test Realty admin cannot INSERT into Test Academy roles'
);
select is_empty(
  $$ update public.roles set name = 'Hacked' where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy role'
);
select is_empty(
  $$ delete from public.roles where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2' returning 1 $$,
  'Test Realty user cannot DELETE Test Academy role'
);
select is_empty(
  $$ update public.roles set name = 'Renamed Owner' where organization_id = '11111111-1111-4111-8111-111111111101' and is_system returning 1 $$,
  'Test Realty admin cannot UPDATE own system role'
);
select is_empty(
  $$ delete from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and is_system returning 1 $$,
  'Test Realty admin cannot DELETE own system role'
);

-- 7. role_permissions: Test Academy hidden & protected
select is(
  (select count(*)::int from public.role_permissions where role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2'),
  0,
  'Test Realty user cannot SELECT Test Academy role_permissions'
);
select throws_ok(
  $$ insert into public.role_permissions (role_id, permission_code, scope) values ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', 'tasks.read', 'own') $$,
  '42501', null, 'Test Realty admin cannot INSERT into Test Academy role_permissions'
);
select is_empty(
  $$ update public.role_permissions set scope = 'organization' where role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2' returning 1 $$,
  'Test Realty user cannot UPDATE Test Academy role_permissions'
);
select is_empty(
  $$ delete from public.role_permissions where role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2' returning 1 $$,
  'Test Realty user cannot DELETE Test Academy role_permissions'
);

-- 8. organization_memberships: Test Academy hidden & protected
select is(
  (select count(*)::int from public.organization_memberships where organization_id = '11111111-1111-4111-8111-111111111102'),
  0,
  'Test Realty user cannot SELECT Test Academy memberships'
);
select is_empty(
  $$ update public.organization_memberships set status = 'deactivated' where organization_id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'Test Realty admin cannot UPDATE Test Academy membership'
);
select throws_ok(
  $$ delete from public.organization_memberships where organization_id = '11111111-1111-4111-8111-111111111102' $$,
  '42501', null, 'Test Realty admin cannot DELETE Test Academy membership'
);

-- 9. audit_logs: Test Academy hidden, direct INSERT blocked, log_audit for Academy blocked
select is(
  (select count(*)::int from public.audit_logs where organization_id = '11111111-1111-4111-8111-111111111102'),
  0,
  'Test Realty admin cannot SELECT Test Academy audit_logs'
);
select throws_ok(
  $$ insert into public.audit_logs (organization_id, action, entity_type) values ('11111111-1111-4111-8111-111111111102', 'fake', 'org') $$,
  '42501', null, 'Direct INSERT into audit_logs is blocked for authenticated users'
);
-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111102', 'fake', 'org', 'id') $$,
  '42501', null, 'log_audit blocks writing an audit log for another organization (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111102', 'fake', 'org', 'id') $$,
  'P0001', null, 'log_audit blocks writing an audit log for another organization (SECURITY DEFINER internal check)'
);
set local role authenticated;

-- 10. platform_users: normal org admin sees 0 rows
select is(
  (select count(*)::int from public.platform_users),
  0,
  'Test Realty admin cannot SELECT platform_users'
);

reset role;

select * from finish();
rollback;
