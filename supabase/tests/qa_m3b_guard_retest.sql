begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(36);

-- ---------------------------------------------------------------------------
-- Independent QA Retest — Stage 3B Backend Finding #1
-- Fixtures (isolated UUID range 80000000-... / 85555555-...):
--   Test Realty (11111111-1111-4111-8111-111111111101):
--     - Owner A (active)
--     - Owner B (active)
--     - Admin (active, non-owner)
--     - Sales Rep (active)
--     - Deactivated Owner (deactivated)
--     - Invited Owner (invited)
--   Test Academy (11111111-1111-4111-8111-111111111102):
--     - Academy Owner (active, sole owner)
--     - Academy Admin (active, non-owner)
--   No-membership user (zero organization_memberships)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'qa-ocg-realty-owner-a@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Realty Owner A"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'qa-ocg-realty-owner-b@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Realty Owner B"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'qa-ocg-realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'qa-ocg-realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'qa-ocg-realty-deact-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Deactivated Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'qa-ocg-realty-invited-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Invited Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000007',
    'authenticated', 'authenticated', 'qa-ocg-academy-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Academy Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000008',
    'authenticated', 'authenticated', 'qa-ocg-academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG Academy Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000009',
    'authenticated', 'authenticated', 'qa-ocg-no-membership@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA OCG No Membership"}'::jsonb, now(), now()
  );

insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
values
  (
    '85555555-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '85555555-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '85555555-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '85555555-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000004',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '85555555-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'deactivated'
  ),
  (
    '85555555-0000-4000-8000-000000000006',
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'invited'
  ),
  (
    '85555555-0000-4000-8000-000000000007',
    '11111111-1111-4111-8111-111111111102',
    '80000000-0000-4000-8000-000000000007',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '85555555-0000-4000-8000-000000000008',
    '11111111-1111-4111-8111-111111111102',
    '80000000-0000-4000-8000-000000000008',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'admin'),
    'admin', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Metadata & ACL checks (4 assertions)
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
  'QA Retest: org_has_other_active_owner is SECURITY DEFINER with search_path = '''''
);

select is(
  (
    select p.proacl is not null
       and p.proacl::text not like '{=X/%'
       and p.proacl::text not like '%,=X/%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'org_has_other_active_owner'
  ),
  true,
  'QA Retest: PUBLIC does not hold EXECUTE on org_has_other_active_owner'
);

select is(
  has_function_privilege('anon', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE'),
  false,
  'QA Retest: anon does not hold EXECUTE on org_has_other_active_owner'
);

select is(
  has_function_privilege('authenticated', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE')
  and has_function_privilege('service_role', 'public.org_has_other_active_owner(uuid, uuid)', 'EXECUTE'),
  true,
  'QA Retest: authenticated (SECURITY INVOKER trigger) and service_role hold EXECUTE'
);

-- ---------------------------------------------------------------------------
-- 2. Direct unauthorized calls -> 42501 & no advisory lock (12 assertions)
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', null,
  'QA Retest: anon direct call rejected with 42501'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: Academy owner calling for Realty rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000008","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: Academy admin calling for Realty rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000009","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: No-membership user calling for Realty rejected with 42501 Forbidden'
);

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111102', null) $$,
  '42501', 'Forbidden',
  'QA Retest: No-membership user calling for Academy rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: Deactivated Realty owner calling for Realty rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: Invited Realty owner calling for Realty rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: Realty non-owner admin calling for Realty rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: Realty sales executive calling for Realty rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000009","role":"service_role","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: authenticated spoofing JWT role=service_role rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.org_has_other_active_owner(null, null) $$,
  '42501', 'Forbidden',
  'QA Retest: active owner calling with null org rejected with 42501 Forbidden'
);

reset role;

select is(
  (
    select count(*)::int
    from pg_catalog.pg_locks
    where locktype = 'advisory'
      and pid = pg_backend_pid()
      and objsubid = 1
  ),
  0,
  'QA Retest: No transaction advisory lock held after denied direct calls'
);

-- ---------------------------------------------------------------------------
-- 3. Authorized direct calls + strict postgres role check (7 assertions)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null),
  true,
  'QA Retest: active Realty owner calling for Realty (null exclude) returns true'
);

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', '85555555-0000-4000-8000-000000000001'),
  true,
  'QA Retest: active Realty owner excluding self sees second active owner'
);

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111102', null) $$,
  '42501', 'Forbidden',
  'QA Retest: active Realty owner calling for Academy rejected with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal1"}';

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111102', '85555555-0000-4000-8000-000000000007'),
  false,
  'QA Retest: sole active Academy owner excluding self returns false'
);

reset role;
set local role service_role;

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null),
  true,
  'QA Retest: service_role calling for Realty returns true'
);

select is(
  public.org_has_other_active_owner(null, null),
  false,
  'QA Retest: service_role calling with null org returns false'
);

reset role;

select throws_ok(
  $$ select public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', null) $$,
  '42501', 'Forbidden',
  'QA Retest: direct postgres session (role=none) is rejected unless set role service_role or owner'
);

-- ---------------------------------------------------------------------------
-- 4. Trigger behaviour unchanged (13 assertions)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '80000000-0000-4000-8000-000000000009',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
      'admin', 'active'
    )
  $$,
  'P0001', 'Forbidden: only an organization owner may assign the owner role',
  'QA Retest: non-owner admin cannot INSERT owner membership'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
        portal_type = 'admin'
    where id = '85555555-0000-4000-8000-000000000004'
  $$,
  'P0001', 'Forbidden: only an organization owner may assign the owner role',
  'QA Retest: non-owner admin cannot promote employee to owner'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Forbidden: only an organization owner may modify an owner membership',
  'QA Retest: non-owner admin cannot demote owner'
);

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Forbidden: only an organization owner may modify an owner membership',
  'QA Retest: non-owner admin cannot deactivate owner'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null,
  'QA Retest: Owner A cannot self-demote even with Owner B active'
);

select lives_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '85555555-0000-4000-8000-000000000002'
  $$,
  'QA Retest: Owner A demotes Owner B via SECURITY INVOKER trigger calling org_has_other_active_owner'
);

select is(
  public.org_has_other_active_owner('11111111-1111-4111-8111-111111111101', '85555555-0000-4000-8000-000000000001'),
  false,
  'QA Retest: sole remaining Owner A excluding self sees false'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Forbidden: only an organization owner may modify an owner membership',
  'QA Retest: demoted Owner B cannot demote Owner A'
);

reset role;
set local role service_role;

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'QA Retest: service_role cannot demote last active owner'
);

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'QA Retest: service_role cannot deactivate last active owner'
);

select throws_ok(
  $$
    delete from public.organization_memberships
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'QA Retest: service_role cannot delete last active owner'
);

select throws_ok(
  $$
    update public.organization_memberships
    set user_id = '80000000-0000-4000-8000-000000000009'
    where id = '85555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Cannot change organization_id or user_id on an existing membership',
  'QA Retest: service_role cannot mutate user_id on membership'
);

reset role;

insert into public.organizations (id, name, slug, type, status)
values ('86666666-0000-4000-8000-000000000001', 'QA Cascade Org', 'qa-ocg-cascade-org', 'standard', 'active');

insert into public.roles (id, organization_id, key, name, is_system)
values ('86666666-0000-4000-8000-000000000002', '86666666-0000-4000-8000-000000000001', 'owner', 'Owner', true);

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values (
  '86666666-0000-4000-8000-000000000001',
  '80000000-0000-4000-8000-000000000001',
  '86666666-0000-4000-8000-000000000002',
  'admin', 'active'
);

select lives_ok(
  $$ delete from public.organizations where id = '86666666-0000-4000-8000-000000000001' $$,
  'QA Retest: deleting an organization cascades cleanly past owner deletion trigger'
);

select * from finish();
rollback;
