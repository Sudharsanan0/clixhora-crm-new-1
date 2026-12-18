begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(34);

-- ---------------------------------------------------------------------------
-- Fixtures: fresh users (owner candidate, invitee, deactivated user, platform user, org admin)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'signup-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Signup Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'invited-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Invited Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'deactivated-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Deactivated Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'platform-check@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Platform Check"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'realty-admin-part2@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Realty Admin Part2"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'candidate-existing@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Existing Candidate"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values ('10000000-0000-4000-8000-000000000004', 'admin');

-- Seed invited, deactivated, and active org-admin memberships in Test Realty
insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '10000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    '10000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'deactivated'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    '10000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. create_organization_with_owner() as signup-owner
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select public.create_organization_with_owner(' ') $$,
  'P0001', null, 'Blank organization name is refused'
);

select lives_ok(
  $$ select public.create_organization_with_owner('Acme Brokers') $$,
  'Authenticated user without an owned org can call create_organization_with_owner'
);

select is(
  (select count(*)::int from public.organizations where name = 'Acme Brokers' and status = 'trialing'),
  1,
  'Creates exactly one trialing organization named Acme Brokers'
);

select ok(
  (
    select trial_ends_at >= now() + interval '13 days 23 hours'
       and trial_ends_at <= now() + interval '14 days 1 hour'
    from public.organizations
    where name = 'Acme Brokers'
  ),
  'Sets trial_ends_at to 14 days from creation'
);

select is(
  (
    select count(*)::int
    from public.roles r
    join public.organizations o on o.id = r.organization_id
    where o.name = 'Acme Brokers' and r.is_system = true
  ),
  5,
  'Creates all 5 system roles for the new organization'
);

select is(
  (
    select count(*)::int
    from public.role_permissions rp
    join public.roles r on r.id = rp.role_id
    join public.organizations o on o.id = r.organization_id
    where o.name = 'Acme Brokers' and r.key = 'owner' and rp.scope = 'organization'
  ),
  11,
  'Copies all 11 organization-scoped permissions onto the owner role'
);

select is(
  (
    select count(*)::int
    from public.organization_memberships om
    join public.organizations o on o.id = om.organization_id
    join public.roles r on r.id = om.role_id
    where o.name = 'Acme Brokers'
      and om.user_id = '10000000-0000-4000-8000-000000000001'
      and om.portal_type = 'admin'
      and om.status = 'active'
      and r.key = 'owner'
  ),
  1,
  'Creates one active admin owner membership for the caller'
);

select is(
  (
    select count(*)::int
    from public.audit_logs al
    join public.organizations o on o.id = al.organization_id
    where o.name = 'Acme Brokers'
      and al.actor_user_id = '10000000-0000-4000-8000-000000000001'
      and al.action = 'organization.created'
  ),
  1,
  'Writes an organization.created audit log entry'
);

select is(
  (
    select count(*)::int
    from public.organization_memberships
    where organization_id in ('11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102')
  ),
  0,
  'create_organization_with_owner cannot be used to join any existing organization'
);

select throws_ok(
  $$ select public.create_organization_with_owner('Second Workspace') $$,
  'P0001', null, 'Second call to create_organization_with_owner by same owner is refused'
);

select is(
  (public.my_portal_access() ->> 'is_platform_user')::boolean,
  false,
  'my_portal_access reports is_platform_user = false for normal org owner'
);

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  1,
  'my_portal_access returns 1 active organization for Acme owner'
);

select is(
  (public.my_portal_access() -> 'organizations' -> 0 ->> 'role_key'),
  'owner',
  'my_portal_access includes role_key = owner and active workspace metadata'
);

-- ---------------------------------------------------------------------------
-- 2. Invited user: excluded from my_portal_access until activate_my_invitation()
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  0,
  'my_portal_access excludes invited (not yet active) memberships'
);

select is(
  (public.activate_my_invitation() ->> 'activated_count')::int,
  1,
  'activate_my_invitation transitions 1 invited membership to active'
);

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  1,
  'my_portal_access includes the organization after activate_my_invitation'
);

-- ---------------------------------------------------------------------------
-- 3. Deactivated user: excluded from my_portal_access and untouched by activate
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select is(
  (public.activate_my_invitation() ->> 'activated_count')::int,
  0,
  'activate_my_invitation never reactivates a deactivated membership'
);

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  0,
  'my_portal_access excludes deactivated memberships'
);

-- ---------------------------------------------------------------------------
-- 4. Role <-> portal trigger checks (both directions via direct INSERT & UPDATE as org admin)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '10000000-0000-4000-8000-000000000006',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
      'admin',
      'invited'
    )
  $$,
  'P0001', null, 'DB trigger rejects non-admin role (sales_executive) with portal_type = admin'
);

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      '10000000-0000-4000-8000-000000000006',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
      'employee',
      'invited'
    )
  $$,
  'P0001', null, 'DB trigger rejects admin role with portal_type = employee'
);

select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin')
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and user_id = '10000000-0000-4000-8000-000000000002'
  $$,
  'P0001', null, 'DB trigger rejects UPDATE changing role to admin without changing portal_type to admin'
);

-- ---------------------------------------------------------------------------
-- 5. Service-role-only helpers: find_auth_user_id_by_email & create_invited_membership
-- ---------------------------------------------------------------------------
select is(
  has_function_privilege('authenticated', 'public.find_auth_user_id_by_email(text)', 'EXECUTE'),
  false,
  'authenticated cannot execute find_auth_user_id_by_email'
);
select is(
  has_function_privilege('authenticated', 'public.create_invited_membership(uuid, uuid, text, text, uuid)', 'EXECUTE'),
  false,
  'authenticated cannot execute create_invited_membership'
);

reset role;
set local role service_role;

select is(
  public.find_auth_user_id_by_email('  CANDIDATE-EXISTING@CLIXHORA.TEST '),
  '10000000-0000-4000-8000-000000000006'::uuid,
  'service_role find_auth_user_id_by_email finds user case-insensitively'
);

select is(
  public.find_auth_user_id_by_email('missing-nobody@clixhora.test'),
  null::uuid,
  'service_role find_auth_user_id_by_email returns null for unknown email'
);

-- Atomic rollback proof: nonexistent inviter causes audit_logs FK failure -> membership must roll back too
select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '10000000-0000-4000-8000-000000000006',
      'sales_executive',
      'employee',
      '99999999-9999-4999-8999-999999999999'
    )
  $$,
  '23503', null, 'create_invited_membership rolls back when audit_logs insert fails'
);

reset role;
select is(
  (
    select count(*)::int
    from public.organization_memberships
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and user_id = '10000000-0000-4000-8000-000000000006'
  ),
  0,
  'Atomic rollback leaves 0 orphan memberships when audit_logs insert fails'
);

set local role service_role;
select lives_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '10000000-0000-4000-8000-000000000006',
      'sales_executive',
      'employee',
      '10000000-0000-4000-8000-000000000005'
    )
  $$,
  'service_role create_invited_membership creates invited membership and audit log atomically'
);

select throws_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '10000000-0000-4000-8000-000000000006',
      'sales_executive',
      'employee',
      '10000000-0000-4000-8000-000000000005'
    )
  $$,
  'P0001', 'ALREADY_WORKSPACE_MEMBER', 'create_invited_membership rejects already-invited/active org members'
);

-- Re-inviting a deactivated user updates them back to invited
select lives_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '10000000-0000-4000-8000-000000000003',
      'manager',
      'employee',
      '10000000-0000-4000-8000-000000000005'
    )
  $$,
  'service_role create_invited_membership allows re-inviting a deactivated user'
);

-- ---------------------------------------------------------------------------
-- 6. Defense-in-depth table privilege revocations + platform flag + anon lock
-- ---------------------------------------------------------------------------
reset role;
select is(
  has_table_privilege('authenticated', 'public.profiles', 'INSERT')
  or has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
  false,
  'authenticated has neither INSERT nor DELETE privilege on public.profiles'
);

select is(
  has_table_privilege('authenticated', 'public.organization_memberships', 'DELETE'),
  false,
  'authenticated does not have DELETE privilege on public.organization_memberships'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';

select is(
  (public.my_portal_access() ->> 'is_platform_user')::boolean,
  true,
  'my_portal_access reports is_platform_user = true for platform_users'
);

reset role;
set local role anon;
set local request.jwt.claims = '{}';

select is_empty(
  $$
    select p.proname::text
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
    order by p.proname
  $$,
  'anon cannot execute any function in public schema including Part 2 RPCs'
);

reset role;

select * from finish();
rollback;
