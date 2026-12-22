begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(21);

-- ---------------------------------------------------------------------------
-- Fixtures: Owner 1, Org Admin (non-owner), Sales Rep, Candidate, Invited user, Second Owner candidate
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '50000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'mp-owner1@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"MP Owner 1"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '50000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'mp-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"MP Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '50000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'mp-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"MP Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '50000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'mp-candidate@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"MP Candidate"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '50000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'mp-invited@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"MP Invited"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '50000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'mp-owner2@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"MP Owner 2"}'::jsonb, now(), now()
  );

-- Seed memberships in Test Realty (11111111-1111-4111-8111-111111111101)
insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
values
  (
    '55555555-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111101',
    '50000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '55555555-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111101',
    '50000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '55555555-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111101',
    '50000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '55555555-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111101',
    '50000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  );

-- ---------------------------------------------------------------------------
-- 1. Non-owner admin cannot assign 'owner' role or edit/demote/deactivate owner
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"50000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select is(public.is_org_owner('11111111-1111-4111-8111-111111111101'), false, 'Admin is not org owner');

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '50000000-0000-4000-8000-000000000004',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
      'admin', 'active'
    )
  $$,
  'P0001', null, 'Org admin cannot INSERT a membership assigning the owner role'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
        portal_type = 'admin'
    where id = '55555555-0000-4000-8000-000000000003'
  $$,
  'P0001', null, 'Org admin cannot promote an employee to owner via UPDATE'
);

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '55555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'Org admin cannot deactivate the owner'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '55555555-0000-4000-8000-000000000001'
  $$,
  'P0001', null, 'Org admin cannot demote the owner'
);

-- ---------------------------------------------------------------------------
-- 2. Immutable user_id & organization_id on UPDATE
-- ---------------------------------------------------------------------------
select throws_ok(
  $$
    update public.organization_memberships
    set user_id = '50000000-0000-4000-8000-000000000004'
    where id = '55555555-0000-4000-8000-000000000003'
  $$,
  'P0001', null, 'Org admin cannot change user_id on an existing membership'
);

select throws_ok(
  $$
    update public.organization_memberships
    set organization_id = '11111111-1111-4111-8111-111111111102'
    where id = '55555555-0000-4000-8000-000000000003'
  $$,
  'P0001', null, 'Org admin cannot change organization_id on an existing membership'
);

-- ---------------------------------------------------------------------------
-- 3. Last active owner cannot be removed/demoted/deactivated; owner CAN add a 2nd owner
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"50000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select is(public.is_org_owner('11111111-1111-4111-8111-111111111101'), true, 'Owner passes is_org_owner');

reset role;

select throws_ok(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where id = '55555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'Last active owner cannot be deactivated'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '55555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'Last active owner cannot be demoted'
);

select throws_ok(
  $$
    delete from public.organization_memberships
    where id = '55555555-0000-4000-8000-000000000001'
  $$,
  'P0001', 'Organization must keep at least one active owner',
  'Last active owner cannot be deleted'
);

-- Owner assigns a second active owner -> now first owner can demote the second owner (keeping 1 active owner)
set local role authenticated;
set local request.jwt.claims = '{"sub":"50000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select lives_ok(
  $$
    insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
    values (
      '55555555-0000-4000-8000-000000000006',
      '11111111-1111-4111-8111-111111111101',
      '50000000-0000-4000-8000-000000000006',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
      'admin', 'active'
    )
  $$,
  'Active owner can assign owner role to another member'
);

select lives_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where id = '55555555-0000-4000-8000-000000000006'
  $$,
  'Owner can demote one owner while another active owner remains'
);

-- ---------------------------------------------------------------------------
-- 4. update_invited_membership_role: service_role only + atomic audit log
-- ---------------------------------------------------------------------------
select is(
  has_function_privilege('anon', 'public.update_invited_membership_role(uuid, uuid, text, text, uuid)', 'EXECUTE')
  or has_function_privilege('authenticated', 'public.update_invited_membership_role(uuid, uuid, text, text, uuid)', 'EXECUTE'),
  false,
  'Neither anon nor authenticated can execute update_invited_membership_role'
);

reset role;
set local role service_role;

-- Atomic rollback proof: nonexistent actor fails audit_logs FK -> role must NOT change
select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '50000000-0000-4000-8000-000000000005',
      'admin',
      'admin',
      '99999999-9999-4999-8999-999999999999'
    )
  $$,
  '23503', null, 'update_invited_membership_role rolls back role change when audit insert fails'
);

reset role;
select is(
  (
    select r.key
    from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.id = '55555555-0000-4000-8000-000000000005'
  ),
  'sales_executive',
  'Pending invite keeps original role after failed audit write'
);

-- Successful update of pending invited membership from sales_executive/employee -> admin/admin
set local role service_role;
select lives_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '50000000-0000-4000-8000-000000000005',
      'admin',
      'admin',
      '50000000-0000-4000-8000-000000000002'
    )
  $$,
  'service_role updates invited membership role and portal_type atomically'
);

-- Active member rejected with ALREADY_WORKSPACE_MEMBER
select throws_ok(
  $$
    select public.update_invited_membership_role(
      '11111111-1111-4111-8111-111111111101',
      '50000000-0000-4000-8000-000000000003',
      'manager',
      'employee',
      '50000000-0000-4000-8000-000000000002'
    )
  $$,
  'P0001', 'ALREADY_WORKSPACE_MEMBER',
  'update_invited_membership_role rejects active members with ALREADY_WORKSPACE_MEMBER'
);

reset role;
select is(
  (
    select r.key || ':' || om.portal_type
    from public.organization_memberships om
    join public.roles r on r.id = om.role_id
    where om.id = '55555555-0000-4000-8000-000000000005'
  ),
  'admin:admin',
  'Pending invited membership now has role admin and portal_type admin'
);

select is(
  (
    select count(*)::int
    from public.audit_logs
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and actor_user_id = '50000000-0000-4000-8000-000000000002'
      and action = 'member.invite_updated'
      and entity_id = '55555555-0000-4000-8000-000000000005'
      and old_value ->> 'role_key' = 'sales_executive'
      and new_value ->> 'role_key' = 'admin'
  ),
  1,
  'Atomic member.invite_updated audit row records old and new roles'
);

-- Organization deletion (ON DELETE CASCADE) still works even with an active owner
insert into public.organizations (id, name, slug, type, status)
values ('66666666-0000-4000-8000-000000000001', 'Cascade Test Org', 'cascade-test-org', 'standard', 'active');

insert into public.roles (id, organization_id, key, name, is_system)
values ('66666666-0000-4000-8000-000000000002', '66666666-0000-4000-8000-000000000001', 'owner', 'Owner', true);

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values (
  '66666666-0000-4000-8000-000000000001',
  '50000000-0000-4000-8000-000000000001',
  '66666666-0000-4000-8000-000000000002',
  'admin', 'active'
);

select lives_ok(
  $$ delete from public.organizations where id = '66666666-0000-4000-8000-000000000001' $$,
  'Deleting an organization cascades cleanly past owner deletion protection'
);

select * from finish();
rollback;
