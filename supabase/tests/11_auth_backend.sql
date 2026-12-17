begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(20);

-- ---------------------------------------------------------------------------
-- Fixtures: 4 fresh users (owner candidate, invitee, deactivated user, platform user)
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
  );

insert into public.platform_users (user_id, platform_role)
values ('10000000-0000-4000-8000-000000000004', 'admin');

-- Seed invited and deactivated memberships in Test Realty for portal access & activation checks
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

-- Cannot join an existing org (still only sees Acme Brokers, zero memberships in Test Realty / Test Academy)
select is(
  (
    select count(*)::int
    from public.organization_memberships
    where organization_id in ('11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102')
  ),
  0,
  'create_organization_with_owner cannot be used to join any existing organization'
);

-- Second call by same user is refused
select throws_ok(
  $$ select public.create_organization_with_owner('Second Workspace') $$,
  'P0001', null, 'Second call to create_organization_with_owner by same owner is refused'
);

-- my_portal_access for Acme owner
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
-- 4. Platform user flag & anon lockout
-- ---------------------------------------------------------------------------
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
  'anon still cannot execute any function in public schema including Part 2 RPCs'
);

reset role;

select * from finish();
rollback;
