begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(24);

-- ---------------------------------------------------------------------------
-- Fixtures:
-- - Realty Owner A, Realty Owner B (2nd owner), Realty Admin, Realty Rep, Realty Invited
-- - Academy Admin
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '60000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'qa3b-realty-owner-a@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B Owner A"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '60000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'qa3b-realty-owner-b@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B Owner B"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '60000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'qa3b-realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '60000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'qa3b-realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '60000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'qa3b-realty-invited@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B Realty Invited"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '60000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'qa3b-academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B Academy Admin"}'::jsonb, now(), now()
  );

-- Academy-only custom role (to test cross-org role assignment/re-invite)
insert into public.roles (id, organization_id, key, name, is_system)
values (
  '66666666-0000-4000-8000-000000000099',
  '11111111-1111-4111-8111-111111111102',
  'academy_only_custom',
  'Academy Only Custom',
  false
);

insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
values
  (
    '65555555-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111101',
    '60000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '65555555-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111101',
    '60000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '65555555-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111101',
    '60000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '65555555-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111101',
    '60000000-0000-4000-8000-000000000004',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '65555555-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111101',
    '60000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  ),
  (
    '65555555-0000-4000-8000-000000000006',
    '11111111-1111-4111-8111-111111111102',
    '60000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'admin'),
    'admin', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Cross-tenant: Academy admin tries owner changes in Realty -> denied
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"60000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';

select is(public.is_org_owner('11111111-1111-4111-8111-111111111101'), false, 'QA 3B: Academy admin is not Realty owner');

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '60000000-0000-4000-8000-000000000006',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
      'admin', 'active'
    )
  $$,
  '42501', null, 'QA 3B: Academy admin cannot INSERT owner membership into Realty'
);

select is_empty(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '65555555-0000-4000-8000-000000000001'
    returning 1
  $$,
  'QA 3B: Academy admin cannot demote Realty owner'
);

select is_empty(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '65555555-0000-4000-8000-000000000001'
    returning 1
  $$,
  'QA 3B: Academy admin cannot deactivate Realty owner'
);

-- ---------------------------------------------------------------------------
-- 2. Realty admin promotes self to owner / sets own role to Academy role -> denied
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"60000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner')
    where id = '65555555-0000-4000-8000-000000000003'
  $$,
  'P0001', null, 'QA 3B: Org admin cannot promote themselves to owner via direct UPDATE'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = '66666666-0000-4000-8000-000000000099',
        portal_type = 'employee'
    where id = '65555555-0000-4000-8000-000000000003'
  $$,
  'P0001', null, 'QA 3B: Org admin cannot set own role to a role from another org'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = '66666666-0000-4000-8000-000000000099'
    where id = '65555555-0000-4000-8000-000000000004'
  $$,
  '42501', null, 'QA 3B: Org admin cannot assign another org role_id to a teammate'
);

-- ---------------------------------------------------------------------------
-- 3. Immutable user_id & organization_id on UPDATE (admin, owner, AND service_role)
-- ---------------------------------------------------------------------------
select throws_ok(
  $$
    update public.organization_memberships
    set user_id = '60000000-0000-4000-8000-000000000006'
    where id = '65555555-0000-4000-8000-000000000004'
  $$,
  'P0001', null, 'QA 3B: Admin cannot change user_id on existing membership'
);

set local request.jwt.claims = '{"sub":"60000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    update public.organization_memberships
    set user_id = '60000000-0000-4000-8000-000000000006'
    where id = '65555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'QA 3B: Owner cannot change own user_id on existing membership'
);

select throws_ok(
  $$
    update public.organization_memberships
    set organization_id = '11111111-1111-4111-8111-111111111102'
    where id = '65555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'QA 3B: Owner cannot change own organization_id on existing membership'
);

reset role;
set local role service_role;

select throws_ok(
  $$
    update public.organization_memberships
    set user_id = '60000000-0000-4000-8000-000000000006'
    where id = '65555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'QA 3B: Even service_role cannot change user_id on existing membership'
);

-- ---------------------------------------------------------------------------
-- 4. Two owners in one transaction:
--    Owner A demotes B -> succeeds; B tries to demote A -> denied;
--    Even service_role cannot demote A -> at least 1 active owner always remains.
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"60000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

-- Owner A also cannot self-demote even while B is active owner (self-update guard)
select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '65555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'QA 3B: Owner A cannot self-demote directly (must use peer owner)'
);

select lives_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '65555555-0000-4000-8000-000000000002'
  $$,
  'QA 3B: Owner A demotes Owner B in same transaction while A remains active owner'
);

set local request.jwt.claims = '{"sub":"60000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '65555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'QA 3B: Demoted Owner B cannot demote Owner A in same transaction'
);

reset role;
set local role service_role;

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '65555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'QA 3B: Last remaining owner A cannot be demoted even by service_role'
);

select is(
  (
    select count(*)::int
    from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.organization_id = '11111111-1111-4111-8111-111111111101'
      and om.user_id in ('60000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000002')
      and om.status = 'active'
      and r.key = 'owner'
  ),
  1,
  'QA 3B: Exactly 1 active owner remains in Realty'
);

-- ---------------------------------------------------------------------------
-- 5. Direct RPC access checks for update_invited_membership_role
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"60000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '60000000-0000-4000-8000-000000000005',
      'manager',
      'employee',
      '60000000-0000-4000-8000-000000000001'
    )
  $$,
  '42501', null, 'QA 3B: authenticated (even org owner) cannot call update_invited_membership_role'
);

reset role;
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '60000000-0000-4000-8000-000000000005',
      'manager',
      'employee',
      '60000000-0000-4000-8000-000000000001'
    )
  $$,
  '42501', null, 'QA 3B: anon cannot call update_invited_membership_role'
);

-- ---------------------------------------------------------------------------
-- 6. service_role update_invited_membership_role rejects cross-org role / owner / mismatch
--    and leaves invited membership unchanged
-- ---------------------------------------------------------------------------
reset role;
set local role service_role;

select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '60000000-0000-4000-8000-000000000005',
      'academy_only_custom',
      'employee',
      '60000000-0000-4000-8000-000000000003'
    )
  $$,
  'P0001', 'Role not found in target organization',
  'QA 3B: update_invited_membership_role rejects role from another org'
);

select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '60000000-0000-4000-8000-000000000005',
      'owner',
      'admin',
      '60000000-0000-4000-8000-000000000001'
    )
  $$,
  'P0001', 'Invalid invited role key',
  'QA 3B: update_invited_membership_role rejects owner role'
);

select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '60000000-0000-4000-8000-000000000005',
      'admin',
      'employee',
      '60000000-0000-4000-8000-000000000003'
    )
  $$,
  'P0001', 'Role and portal_type mismatch',
  'QA 3B: update_invited_membership_role rejects role/portal mismatch'
);

reset role;
select is(
  (
    select r.key || ':' || om.portal_type || ':' || om.status
    from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.id = '65555555-0000-4000-8000-000000000005'
  ),
  'sales_executive:employee:invited',
  'QA 3B: Invited membership remains untouched after rejected updates'
);

-- ---------------------------------------------------------------------------
-- 7. Check trigger functions and helper privileges
-- ---------------------------------------------------------------------------
select is(
  has_function_privilege('anon', 'public.is_org_owner(uuid)', 'EXECUTE')
  or has_function_privilege('anon', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE')
  or has_function_privilege('anon', 'public.protect_membership_owner_and_identity()', 'EXECUTE')
  or has_function_privilege('anon', 'public.protect_last_org_owner_on_delete()', 'EXECUTE')
  or has_function_privilege('anon', 'public.update_invited_membership_role(uuid, uuid, text, text, uuid)', 'EXECUTE'),
  false,
  'QA 3B: anon cannot execute any function from 20261219120000_membership_protection.sql'
);

select is(
  (
    select count(*)::int
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'is_org_owner',
        'org_has_other_active_owner',
        'protect_membership_owner_and_identity',
        'protect_last_org_owner_on_delete',
        'update_invited_membership_role'
      )
      and array_to_string(p.proconfig, ',') like '%search_path=""%'
  ),
  5,
  'QA 3B: All 5 functions in 20261219120000_membership_protection.sql set search_path = '''''
);

select * from finish();
rollback;
