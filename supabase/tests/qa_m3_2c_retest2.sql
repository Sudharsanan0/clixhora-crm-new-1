begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(6);

-- ---------------------------------------------------------------------------
-- Fixtures
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, deleted_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '40000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'retest2-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest2 Admin"}'::jsonb, now(), now(), null
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '40000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'retest2-softdeleted@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest2 Soft Deleted"}'::jsonb, now(), now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '40000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'retest2-academy-active@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Retest2 Academy Active"}'::jsonb, now(), now(), null
  );

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '40000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '40000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'manager'),
    'employee', 'active'
  );

set local role service_role;

-- 1. find_auth_user_id_by_email ignores soft-deleted users
select is(
  public.find_auth_user_id_by_email('retest2-softdeleted@clixhora.test'),
  null::uuid,
  'QA Retest2: find_auth_user_id_by_email ignores soft-deleted auth users'
);

-- 2. create_invited_membership rejects nonexistent role_key cleanly
select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '40000000-0000-4000-8000-000000000003',
      'nonexistent_role',
      'employee',
      '40000000-0000-4000-8000-000000000001'
    )
  $$,
  'P0001', 'Role not found in target organization',
  'QA Retest2: create_invited_membership rejects nonexistent role_key'
);

-- 3. Invite existing Academy user into Realty -> invited in Realty, Academy untouched, race raises ALREADY_WORKSPACE_MEMBER
select lives_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '40000000-0000-4000-8000-000000000003',
      'sales_executive',
      'employee',
      '40000000-0000-4000-8000-000000000001'
    )
  $$,
  'QA Retest2: Existing Academy user invited into Realty via create_invited_membership'
);

select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '40000000-0000-4000-8000-000000000003',
      'sales_executive',
      'employee',
      '40000000-0000-4000-8000-000000000001'
    )
  $$,
  'P0001', 'ALREADY_WORKSPACE_MEMBER',
  'QA Retest2: Concurrent/duplicate create_invited_membership raises ALREADY_WORKSPACE_MEMBER'
);

-- 4. Activate Realty invite as user 3 -> Realty active, Academy still active
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"40000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select is(
  (public.activate_my_invitation() ->> 'activated_count')::int,
  1,
  'QA Retest2: activate_my_invitation activates only the 1 invited Realty membership'
);

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  2,
  'QA Retest2: my_portal_access shows both Academy and newly activated Realty'
);

reset role;

select * from finish();
rollback;
