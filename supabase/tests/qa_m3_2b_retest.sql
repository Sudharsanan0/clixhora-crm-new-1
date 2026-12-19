begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(19);

-- ---------------------------------------------------------------------------
-- Fixtures: Realty admin, Realty rep, Academy active user
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'retest-realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'retest-realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'retest-academy-user@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest Academy User"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '30000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'retest-candidate@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest Candidate"}'::jsonb, now(), now()
  );

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '30000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    '30000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '30000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'manager'),
    'employee', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Existing Academy user invited into Realty -> invited in Realty only; Academy untouched
-- ---------------------------------------------------------------------------
set local role service_role;

select lives_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '30000000-0000-4000-8000-000000000003',
      'sales_executive',
      'employee',
      '30000000-0000-4000-8000-000000000001'
    )
  $$,
  'QA Retest: Existing Academy user can be invited into Realty'
);

reset role;

select is(
  (
    select status
    from public.organization_memberships
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and user_id = '30000000-0000-4000-8000-000000000003'
  ),
  'invited',
  'QA Retest: New Realty membership has status = invited'
);

select is(
  (
    select status
    from public.organization_memberships
    where organization_id = '11111111-1111-4111-8111-111111111102'
      and user_id = '30000000-0000-4000-8000-000000000003'
  ),
  'active',
  'QA Retest: Existing Academy membership remains active untouched'
);

select is(
  (
    select count(*)::int
    from public.audit_logs
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and actor_user_id = '30000000-0000-4000-8000-000000000001'
      and action = 'member.invited'
  ),
  1,
  'QA Retest: Realty audit log recorded for cross-org existing-user invite'
);

select is(
  (
    select count(*)::int
    from public.audit_logs
    where organization_id = '11111111-1111-4111-8111-111111111102'
      and action = 'member.invited'
  ),
  0,
  'QA Retest: Academy audit logs untouched'
);

-- ---------------------------------------------------------------------------
-- 2. Same user/email invited twice into Realty -> ALREADY_WORKSPACE_MEMBER & still 1 row
-- ---------------------------------------------------------------------------
set local role service_role;

select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '30000000-0000-4000-8000-000000000003',
      'sales_executive',
      'employee',
      '30000000-0000-4000-8000-000000000001'
    )
  $$,
  'P0001', 'ALREADY_WORKSPACE_MEMBER',
  'QA Retest: Second invite for same user in Realty raises ALREADY_WORKSPACE_MEMBER'
);

reset role;

select is(
  (
    select count(*)::int
    from public.organization_memberships
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and user_id = '30000000-0000-4000-8000-000000000003'
  ),
  1,
  'QA Retest: Still exactly 1 Realty membership row after duplicate invite attempt'
);

-- ---------------------------------------------------------------------------
-- 3. Direct calls to service_role helpers by authenticated / anon -> permission denied
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"30000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.find_auth_user_id_by_email('retest-academy-user@clixhora.test') $$,
  '42501', null, 'QA Retest: Employee cannot execute find_auth_user_id_by_email'
);

set local request.jwt.claims = '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.find_auth_user_id_by_email('retest-academy-user@clixhora.test') $$,
  '42501', null, 'QA Retest: Org admin cannot execute find_auth_user_id_by_email'
);

select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '30000000-0000-4000-8000-000000000003',
      'sales_executive',
      'employee',
      '30000000-0000-4000-8000-000000000001'
    )
  $$,
  '42501', null, 'QA Retest: Org admin cannot execute create_invited_membership directly'
);

reset role;
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ select public.find_auth_user_id_by_email('retest-academy-user@clixhora.test') $$,
  '42501', null, 'QA Retest: anon cannot execute find_auth_user_id_by_email'
);

select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '30000000-0000-4000-8000-000000000003',
      'sales_executive',
      'employee',
      '30000000-0000-4000-8000-000000000001'
    )
  $$,
  '42501', null, 'QA Retest: anon cannot execute create_invited_membership'
);

-- ---------------------------------------------------------------------------
-- 4. Org admin direct INSERT/UPDATE with role <-> portal mismatch rejected
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"30000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '30000000-0000-4000-8000-000000000004',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
      'admin', 'invited'
    )
  $$,
  'P0001', null, 'QA Retest: Direct INSERT sales_executive + portal admin rejected'
);

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '30000000-0000-4000-8000-000000000004',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
      'employee', 'invited'
    )
  $$,
  'P0001', null, 'QA Retest: Direct INSERT admin + portal employee rejected'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and user_id = '30000000-0000-4000-8000-000000000002'
  $$,
  'P0001', null, 'QA Retest: Direct UPDATE role to admin with portal employee rejected'
);

select throws_ok(
  $$
    update public.organization_memberships
    set portal_type = 'admin'
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and user_id = '30000000-0000-4000-8000-000000000002'
  $$,
  'P0001', null, 'QA Retest: Direct UPDATE portal to admin with sales_executive rejected'
);

-- ---------------------------------------------------------------------------
-- 5. L1 unused table privileges revoked
-- ---------------------------------------------------------------------------
reset role;

select is(
  has_table_privilege('authenticated', 'public.profiles', 'INSERT'),
  false,
  'QA Retest: authenticated lacks INSERT on public.profiles'
);

select is(
  has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
  false,
  'QA Retest: authenticated lacks DELETE on public.profiles'
);

select is(
  has_table_privilege('authenticated', 'public.organization_memberships', 'DELETE'),
  false,
  'QA Retest: authenticated lacks DELETE on public.organization_memberships'
);

select * from finish();
rollback;
