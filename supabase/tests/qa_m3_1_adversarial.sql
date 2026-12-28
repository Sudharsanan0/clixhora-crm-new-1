begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(83);

-- ---------------------------------------------------------------------------
-- Test fixtures (rolled back at the end of transaction)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'authenticated', 'authenticated', 'qa-realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    'authenticated', 'authenticated', 'qa-realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    'authenticated', 'authenticated', 'qa-realty-invited@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Realty Invited"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'authenticated', 'authenticated', 'qa-academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Academy Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee8',
    'authenticated', 'authenticated', 'qa-orphan-2@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Orphan User 2"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee9',
    'authenticated', 'authenticated', 'qa-orphan@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Orphan User"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    'authenticated', 'authenticated', 'qa-dual-user@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Dual Org User"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'ffffffff-ffff-4fff-8fff-fffffffffff1',
    'authenticated', 'authenticated', 'qa-super-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Platform Admin"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values ('ffffffff-ffff-4fff-8fff-fffffffffff1', 'owner');

insert into public.departments (id, organization_id, name)
values
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd1', '11111111-1111-4111-8111-111111111101', 'QA Realty Dept'),
  ('dddddddd-dddd-4ddd-8ddd-ddddddddddd2', '11111111-1111-4111-8111-111111111102', 'QA Academy Dept');

insert into public.teams (id, organization_id, name)
values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', '11111111-1111-4111-8111-111111111101', 'QA Realty Team'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', '11111111-1111-4111-8111-111111111102', 'QA Academy Team');

insert into public.roles (id, organization_id, key, name, is_system)
values
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc1', '11111111-1111-4111-8111-111111111101', 'qa_custom_realty', 'QA Custom Realty', false),
  ('cccccccc-cccc-4ccc-8ccc-ccccccccccc2', '11111111-1111-4111-8111-111111111102', 'qa_custom_academy', 'QA Custom Academy', false);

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
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
  ),
  (
    '99999999-9999-4999-8999-999999999904',
    '11111111-1111-4111-8111-111111111102',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'owner'),
    'admin', 'active', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
  ),
  (
    '99999999-9999-4999-8999-999999999905',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
  ),
  (
    '99999999-9999-4999-8999-999999999906',
    '11111111-1111-4111-8111-111111111102',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'sales_executive'),
    'employee', 'active', 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
  );

insert into public.team_members (team_id, membership_id)
values
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', '99999999-9999-4999-8999-999999999902'),
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2', '99999999-9999-4999-8999-999999999904');

insert into public.audit_logs (id, organization_id, actor_user_id, action, entity_type, entity_id, reason)
values
  (
    '77777777-7777-4777-8777-777777777701',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'qa.seed', 'organization', '11111111-1111-4111-8111-111111111101', 'Realty QA log'
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    '11111111-1111-4111-8111-111111111102',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1',
    'qa.seed', 'organization', '11111111-1111-4111-8111-111111111102', 'Academy QA log'
  );

-- ---------------------------------------------------------------------------
-- 1. Realty Admin adversarial cross-tenant & privilege escalation tests
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';

-- 1a. Moving own membership / team / department / role / role_permissions / team_members to Academy must fail
select throws_ok(
  $$
    update public.organization_memberships
    set organization_id = '11111111-1111-4111-8111-111111111102'
    where id = '99999999-9999-4999-8999-999999999901'
  $$,
  'P0001', null, 'QA: Realty admin cannot UPDATE own membership organization_id to Academy'
);

select throws_ok(
  $$
    update public.teams
    set organization_id = '11111111-1111-4111-8111-111111111102'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'
  $$,
  '42501', null, 'QA: Realty admin cannot UPDATE own team organization_id to Academy'
);

select throws_ok(
  $$
    update public.departments
    set organization_id = '11111111-1111-4111-8111-111111111102'
    where id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd1'
  $$,
  '42501', null, 'QA: Realty admin cannot UPDATE own department organization_id to Academy'
);

select throws_ok(
  $$
    update public.roles
    set organization_id = '11111111-1111-4111-8111-111111111102'
    where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  $$,
  '42501', null, 'QA: Realty admin cannot UPDATE custom role organization_id to Academy'
);

select throws_ok(
  $$
    update public.roles
    set is_system = true
    where id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  $$,
  '42501', null, 'QA: Realty admin cannot promote custom role to is_system = true'
);

select throws_ok(
  $$
    update public.role_permissions
    set role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2'
    where role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc1'
  $$,
  '42501', null, 'QA: Realty admin cannot UPDATE role_permissions to point to Academy role'
);

select throws_ok(
  $$
    update public.team_members
    set team_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee2'
    where team_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1'
      and membership_id = '99999999-9999-4999-8999-999999999902'
  $$,
  '42501', null, 'QA: Realty admin cannot move team_member into Academy team'
);

select throws_ok(
  $$
    insert into public.team_members (team_id, membership_id)
    values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1', '99999999-9999-4999-8999-999999999904')
  $$,
  '42501', null, 'QA: Realty admin cannot add Academy membership into Realty team'
);

-- 1b. Direct INSERT into Academy must fail
select throws_ok(
  $$
    insert into public.roles (organization_id, key, name, is_system)
    values ('11111111-1111-4111-8111-111111111102', 'rogue', 'Rogue', false)
  $$,
  '42501', null, 'QA: Realty admin cannot INSERT role into Academy'
);

select throws_ok(
  $$
    insert into public.teams (organization_id, name)
    values ('11111111-1111-4111-8111-111111111102', 'Rogue Team')
  $$,
  '42501', null, 'QA: Realty admin cannot INSERT team into Academy'
);

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111102',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee9',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'sales_executive'),
      'employee', 'active'
    )
  $$,
  '42501', null, 'QA: Realty admin cannot INSERT membership into Academy'
);

-- 1c. Cross-tenant FK reference checks on organization_memberships (role_id / department_id from Academy!)
select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee9',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
      'employee', 'active'
    )
  $$,
  '42501', null, 'QA: Realty admin cannot INSERT Realty membership referencing Academy role_id'
);

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status, department_id)
    values (
      '11111111-1111-4111-8111-111111111101',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee9',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      'employee', 'active',
      'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
    )
  $$,
  '42501', null, 'QA: Realty admin cannot INSERT Realty membership referencing Academy department_id'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2'
    where id = '99999999-9999-4999-8999-999999999902'
  $$,
  '42501', null, 'QA: Realty admin cannot UPDATE Realty membership to reference Academy role_id'
);

select throws_ok(
  $$
    update public.organization_memberships
    set department_id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
    where id = '99999999-9999-4999-8999-999999999902'
  $$,
  '42501', null, 'QA: Realty admin cannot UPDATE Realty membership to reference Academy department_id'
);

-- 1d. System role & system role_permissions protection
select is_empty(
  $$
    update public.roles set name = 'Hacked System'
    where organization_id = '11111111-1111-4111-8111-111111111101' and is_system
    returning 1
  $$,
  'QA: Org admin cannot UPDATE own system roles'
);

select is_empty(
  $$
    delete from public.roles
    where organization_id = '11111111-1111-4111-8111-111111111101' and is_system
    returning 1
  $$,
  'QA: Org admin cannot DELETE own system roles'
);

select throws_ok(
  $$
    insert into public.role_permissions (role_id, permission_code, scope)
    values (
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'viewer'),
      'org.manage_members', 'organization'
    )
  $$,
  '42501', null, 'QA: Org admin cannot INSERT role_permissions onto a system role'
);

select is_empty(
  $$
    update public.role_permissions
    set scope = 'organization'
    where role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive')
    returning 1
  $$,
  'QA: Org admin cannot UPDATE role_permissions on a system role'
);

select is_empty(
  $$
    delete from public.role_permissions
    where role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive')
    returning 1
  $$,
  'QA: Org admin cannot DELETE role_permissions on a system role'
);

-- 1e. Org admin self-modification of portal_type / status blocked
select throws_ok(
  $$
    update public.organization_memberships
    set portal_type = 'employee'
    where id = '99999999-9999-4999-8999-999999999901'
  $$,
  'P0001', null, 'QA: Org admin cannot change own portal_type'
);

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '99999999-9999-4999-8999-999999999901'
  $$,
  'P0001', null, 'QA: Org admin cannot change own status'
);

-- 1f. Restricted tables & audit_logs checks
-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111102', 'rogue', 'org', 'id') $$,
  '42501', null, 'QA: Realty admin cannot call log_audit for Academy (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111102', 'rogue', 'org', 'id') $$,
  'P0001', null, 'QA: Realty admin cannot call log_audit for Academy (SECURITY DEFINER internal check)'
);
set local role authenticated;

-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$ select public.log_audit(null, 'platform.hack', 'platform', 'id') $$,
  '42501', null, 'QA: Realty admin cannot call log_audit with null org (platform-wide) (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select public.log_audit(null, 'platform.hack', 'platform', 'id') $$,
  'P0001', null, 'QA: Realty admin cannot call log_audit with null org (platform-wide) (SECURITY DEFINER internal check)'
);
set local role authenticated;

select throws_ok(
  $$ update public.audit_logs set action = 'tamper' where id = '77777777-7777-4777-8777-777777777701' $$,
  '42501', null, 'QA: Authenticated user cannot UPDATE audit_logs'
);

select throws_ok(
  $$ delete from public.audit_logs where id = '77777777-7777-4777-8777-777777777701' $$,
  '42501', null, 'QA: Authenticated user cannot DELETE audit_logs'
);

select throws_ok(
  $$ insert into public.permissions (code, description) values ('rogue.perm', 'Rogue') $$,
  '42501', null, 'QA: Authenticated user cannot INSERT permissions'
);

select throws_ok(
  $$ insert into public.profiles (id, full_name) values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee8', 'Fake') $$,
  '42501', null, 'QA: Authenticated user cannot INSERT profiles directly'
);

select throws_ok(
  $$ delete from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1' $$,
  '42501', null, 'QA: Authenticated user cannot DELETE own profile'
);

-- ---------------------------------------------------------------------------
-- 2. Employee cannot escalate or write org configuration
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2","role":"authenticated","aal":"aal1"}';

select is_empty(
  $$
    update public.organization_memberships
    set portal_type = 'admin',
        role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner')
    where id = '99999999-9999-4999-8999-999999999902'
    returning 1
  $$,
  'QA: Employee cannot escalate own membership to admin/owner'
);

select throws_ok(
  $$ insert into public.roles (organization_id, key, name, is_system) values ('11111111-1111-4111-8111-111111111101', 'emp_role', 'Emp Role', false) $$,
  '42501', null, 'QA: Employee cannot INSERT role in own org'
);

select throws_ok(
  $$ insert into public.teams (organization_id, name) values ('11111111-1111-4111-8111-111111111101', 'Emp Team') $$,
  '42501', null, 'QA: Employee cannot INSERT team in own org'
);

select throws_ok(
  $$ insert into public.departments (organization_id, name) values ('11111111-1111-4111-8111-111111111101', 'Emp Dept') $$,
  '42501', null, 'QA: Employee cannot INSERT department in own org'
);

select is(public.is_org_admin('11111111-1111-4111-8111-111111111101'), false, 'QA: Employee fails is_org_admin');

-- ---------------------------------------------------------------------------
-- 3. Invited (not active) user has no org access
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3","role":"authenticated","aal":"aal1"}';

select is(public.is_member('11111111-1111-4111-8111-111111111101'), false, 'QA: Invited user is not an active member');
select is((select count(*)::int from public.organizations), 0, 'QA: Invited user sees 0 organizations');
select is((select count(*)::int from public.organization_memberships), 0, 'QA: Invited user sees 0 memberships');
select is((select count(*)::int from public.profiles), 1, 'QA: Invited user sees only own profile');

-- ---------------------------------------------------------------------------
-- 4. User with NO memberships sees zero rows in every tenant table
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee9","role":"authenticated","aal":"aal1"}';

select is((select count(*)::int from public.organizations), 0, 'QA: Orphan user sees 0 organizations');
select is((select count(*)::int from public.profiles), 1, 'QA: Orphan user sees only own profile');
select is((select count(*)::int from public.platform_users), 0, 'QA: Orphan user sees 0 platform_users');
select is((select count(*)::int from public.departments), 0, 'QA: Orphan user sees 0 departments');
select is((select count(*)::int from public.teams), 0, 'QA: Orphan user sees 0 teams');
select is((select count(*)::int from public.team_members), 0, 'QA: Orphan user sees 0 team_members');
select is((select count(*)::int from public.roles), 0, 'QA: Orphan user sees 0 roles');
select is((select count(*)::int from public.role_permissions), 0, 'QA: Orphan user sees 0 role_permissions');
select is((select count(*)::int from public.organization_memberships), 0, 'QA: Orphan user sees 0 organization_memberships');
select is((select count(*)::int from public.audit_logs), 0, 'QA: Orphan user sees 0 audit_logs');
select is((select count(*)::int from public.permissions), 11, 'QA: Orphan authenticated user can read permissions catalog');

-- ---------------------------------------------------------------------------
-- 5. Deactivated ORG ADMIN loses all access & write privileges immediately
-- ---------------------------------------------------------------------------
reset role;
update public.organization_memberships
set status = 'deactivated'
where id = '99999999-9999-4999-8999-999999999901';

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';

select is(public.is_member('11111111-1111-4111-8111-111111111101'), false, 'QA: Deactivated admin fails is_member()');
select is(public.is_org_admin('11111111-1111-4111-8111-111111111101'), false, 'QA: Deactivated admin fails is_org_admin()');
select is(public.has_permission('11111111-1111-4111-8111-111111111101', 'org.manage_members'), false, 'QA: Deactivated admin fails has_permission()');
select is_empty($$ select public.current_user_org_ids() $$, 'QA: Deactivated admin has empty current_user_org_ids()');
select is((select count(*)::int from public.organizations), 0, 'QA: Deactivated admin sees 0 organizations');
select is((select count(*)::int from public.departments), 0, 'QA: Deactivated admin sees 0 departments');
select is((select count(*)::int from public.teams), 0, 'QA: Deactivated admin sees 0 teams');
select is((select count(*)::int from public.organization_memberships), 0, 'QA: Deactivated admin sees 0 memberships');
select is((select count(*)::int from public.audit_logs), 0, 'QA: Deactivated admin sees 0 audit_logs');

select throws_ok(
  $$ insert into public.teams (organization_id, name) values ('11111111-1111-4111-8111-111111111101', 'Ghost Team') $$,
  '42501', null, 'QA: Deactivated admin cannot INSERT teams in former org'
);

-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111101', 'ghost', 'org', '1') $$,
  '42501', null, 'QA: Deactivated admin cannot call log_audit for former org (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111101', 'ghost', 'org', '1') $$,
  'P0001', null, 'QA: Deactivated admin cannot call log_audit for former org (SECURITY DEFINER internal check)'
);
set local role authenticated;

-- ---------------------------------------------------------------------------
-- 6. Platform user aal1 vs aal2 across tables
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal1"}';

select is((select count(*)::int from public.organizations), 0, 'QA: Platform user aal1 sees 0 organizations');
select is((select count(*)::int from public.departments), 0, 'QA: Platform user aal1 sees 0 departments');
select is((select count(*)::int from public.audit_logs), 0, 'QA: Platform user aal1 sees 0 audit_logs');

set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal2"}';

select is((select count(*)::int from public.organizations), 2, 'QA: Platform user aal2 sees all 2 organizations');
select is((select count(*)::int from public.departments), 2, 'QA: Platform user aal2 sees all 2 departments');
select is((select count(*)::int from public.audit_logs), 2, 'QA: Platform user aal2 sees all 2 audit_logs');
-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$ select public.log_audit(null, 'platform.check', 'system', 'ok') $$,
  '42501', null, 'QA: Platform user aal2 can call log_audit with null org (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal2"}';
select lives_ok(
  $$ select public.log_audit(null, 'platform.check', 'system', 'ok') $$,
  'QA: Platform user aal2 can call log_audit with null org (SECURITY DEFINER internal check)'
);
set local role authenticated;

-- ---------------------------------------------------------------------------
-- 7. Role anon reads NOTHING from any of the 11 tables
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok($$ select 1 from public.platform_users limit 1 $$, '42501', null, 'QA: anon cannot read platform_users');
select throws_ok($$ select 1 from public.departments limit 1 $$, '42501', null, 'QA: anon cannot read departments');
select throws_ok($$ select 1 from public.teams limit 1 $$, '42501', null, 'QA: anon cannot read teams');
select throws_ok($$ select 1 from public.team_members limit 1 $$, '42501', null, 'QA: anon cannot read team_members');
select throws_ok($$ select 1 from public.roles limit 1 $$, '42501', null, 'QA: anon cannot read roles');
select throws_ok($$ select 1 from public.role_permissions limit 1 $$, '42501', null, 'QA: anon cannot read role_permissions');
select throws_ok($$ select 1 from public.organization_memberships limit 1 $$, '42501', null, 'QA: anon cannot read organization_memberships');
select throws_ok($$ select 1 from public.audit_logs limit 1 $$, '42501', null, 'QA: anon cannot read audit_logs');

-- ---------------------------------------------------------------------------
-- 8. Dual-org user (Realty admin + Academy employee) cross-tenant FK injection
--    Tests unqualified organization_id shadowing in memberships WITH CHECK!
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa4","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee9',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc2',
      'employee', 'active'
    )
  $$,
  '42501', null, 'QA BUG CHECK: Dual-org user cannot INSERT Realty membership with Academy role_id'
);

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status, department_id)
    values (
      '11111111-1111-4111-8111-111111111101',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee8',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc1',
      'employee', 'active',
      'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
    )
  $$,
  '42501', null, 'QA BUG CHECK: Dual-org user cannot INSERT Realty membership with Academy department_id'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc2'
    where id = '99999999-9999-4999-8999-999999999902'
  $$,
  '42501', null, 'QA BUG CHECK: Dual-org user cannot UPDATE Realty membership to Academy role_id'
);

select throws_ok(
  $$
    update public.organization_memberships
    set department_id = 'dddddddd-dddd-4ddd-8ddd-ddddddddddd2'
    where id = '99999999-9999-4999-8999-999999999902'
  $$,
  '42501', null, 'QA BUG CHECK: Dual-org user cannot UPDATE Realty membership to Academy department_id'
);

reset role;

select * from finish();
rollback;
