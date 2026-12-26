begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(22);

-- ---------------------------------------------------------------------------
-- Fixtures:
-- - Test Realty (11111111-1111-4111-8111-111111111101):
--   Owner A, Owner B (2nd active owner), Admin (non-owner), Sales Rep
-- - Test Academy (11111111-1111-4111-8111-111111111102):
--   Academy Admin (also tested as cross-tenant caller against Realty)
-- - No-membership user (authenticated user with zero organization_memberships)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '70000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'ocg-realty-owner-a@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"OCG Realty Owner A"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '70000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'ocg-realty-owner-b@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"OCG Realty Owner B"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '70000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'ocg-realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"OCG Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '70000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'ocg-realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"OCG Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '70000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'ocg-academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"OCG Academy Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '70000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'ocg-no-membership@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"OCG No Membership"}'::jsonb, now(), now()
  );

insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
values
  (
    '75555555-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111101',
    '70000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '75555555-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111101',
    '70000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '75555555-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111101',
    '70000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '75555555-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111101',
    '70000000-0000-4000-8000-000000000004',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '75555555-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111102',
    '70000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'admin'),
    'admin', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Metadata & grant checks
-- ---------------------------------------------------------------------------
select is(
  (
    select p.prosecdef and array_to_string(p.proconfig, ',') like '%search_path=""%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'org_has_other_active_owner'
  ),
  true,
  'org_has_other_active_owner keeps SECURITY DEFINER and search_path = '''''
);

select is(
  has_function_privilege('anon', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE'),
  false,
  'anon cannot execute org_has_other_active_owner'
);

select is(
  has_function_privilege('authenticated', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE')
  and has_function_privilege('service_role', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE'),
  true,
  'authenticated (for SECURITY INVOKER trigger) and service_role retain EXECUTE'
);

-- ---------------------------------------------------------------------------
-- 2. Direct calls denied (42501) for unauthorized callers
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', null,
  'anon direct call is rejected with 42501'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'Academy user calling org_has_other_active_owner for Realty gets 42501'
);

-- User with no memberships -> 42501
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'User with no memberships calling org_has_other_active_owner gets 42501'
);

-- Realty non-owner admin -> 42501
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'Non-owner Realty admin calling org_has_other_active_owner directly gets 42501'
);

-- Realty sales executive -> 42501
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'Realty employee calling org_has_other_active_owner directly gets 42501'
);

-- Spoofed JWT role claim as authenticated -> still 42501
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000006","role":"service_role","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'authenticated user spoofing role=service_role in JWT claims still gets 42501'
);

-- ---------------------------------------------------------------------------
-- 3. Direct calls allowed for org owner (own org only) and service_role
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null),
  true,
  'Realty owner calling org_has_other_active_owner for Realty succeeds (null exclude)'
);

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', '75555555-0000-4000-8000-000000000001'),
  true,
  'Realty owner excluding self sees second active owner in Realty'
);

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111102', null) $$,
  '42501', 'Forbidden',
  'Realty owner calling org_has_other_active_owner for Academy gets 42501'
);

select throws_ok(
  $$ select public.org_has_other_active_owner(null, null) $$,
  '42501', 'Forbidden',
  'Realty owner calling org_has_other_active_owner with null org gets 42501'
);

reset role;
set local role service_role;

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null),
  true,
  'service_role calling org_has_other_active_owner succeeds'
);

-- ---------------------------------------------------------------------------
-- 4. Owner protection behaviour still works through triggers (including
--    SECURITY INVOKER trigger calling org_has_other_active_owner as authenticated)
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '70000000-0000-4000-8000-000000000006',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
      'admin', 'active'
    )
  $$,
  'P0001', 'Forbidden: only an organization owner may assign the owner role',
  'Non-owner admin still cannot INSERT an owner membership via trigger'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '75555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Forbidden: only an organization owner may modify an owner membership',
  'Non-owner admin still cannot demote an owner via trigger'
);

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '75555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Forbidden: only an organization owner may modify an owner membership',
  'Non-owner admin still cannot deactivate an owner via trigger'
);

-- Owner A demotes Owner B while Owner A stays active (exercises SECURITY INVOKER
-- trigger calling org_has_other_active_owner as `authenticated` with trigger depth > 0).
set local request.jwt.claims = '{"sub":"70000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select lives_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '75555555-0000-4000-8000-000000000002'
  $$,
  'Owner A can demote Owner B via trigger while another active owner remains'
);

-- Now Owner A is the sole active owner: direct call excluding self returns false.
select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', '75555555-0000-4000-8000-000000000001'),
  false,
  'Sole remaining owner excluding self sees false'
);

-- Last active owner still cannot be demoted, deactivated, or deleted even by service_role.
reset role;
set local role service_role;

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '75555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'Last active owner still cannot be demoted via trigger'
);

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '75555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'Last active owner still cannot be deactivated via trigger'
);

select throws_ok(
  $$
    delete from public.organization_memberships
    where id = '75555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'Last active owner still cannot be deleted via trigger'
);

select * from finish();
rollback;
