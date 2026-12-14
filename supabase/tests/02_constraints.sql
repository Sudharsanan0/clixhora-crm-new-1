begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(11);

-- 1. Organization type and status CHECK constraints
select throws_ok(
  $$
    insert into public.organizations (name, slug, type)
    values ('Bad Type Org', 'bad-type-org', 'enterprise')
  $$,
  '23514',
  null,
  'Invalid organization type is rejected'
);

select throws_ok(
  $$
    insert into public.organizations (name, slug, status)
    values ('Bad Status Org', 'bad-status-org', 'archived')
  $$,
  '23514',
  null,
  'Invalid organization status is rejected'
);

-- 2. Insert two temporary organizations and two auth.users for constraint/trigger tests
insert into public.organizations (id, name, slug, type, status)
values
  ('22222222-2222-4222-8222-222222222201', 'Constraint Org A', 'constraint-org-a', 'standard', 'active'),
  ('22222222-2222-4222-8222-222222222202', 'Constraint Org B', 'constraint-org-b', 'standard', 'active');

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values (
  '00000000-0000-0000-0000-000000000000',
  '33333333-3333-4333-8333-333333333301',
  'authenticated',
  'authenticated',
  'pgtap-user@clixhora.test',
  'not-a-real-hash',
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Test User"}'::jsonb,
  now(),
  now()
);

-- 3. Profile row automatically created on auth.users insert
select is(
  (select full_name from public.profiles where id = '33333333-3333-4333-8333-333333333301'),
  'Test User',
  'Inserting into auth.users automatically creates a matching public.profiles row'
);

-- 4. Role key unique per organization (same key allowed across different orgs, rejected in same org)
select lives_ok(
  $$
    insert into public.roles (id, organization_id, key, name, is_system)
    values ('44444444-4444-4444-8444-444444444401', '22222222-2222-4222-8222-222222222201', 'closer', 'Closer', false)
  $$,
  'Creating a role in Org A succeeds'
);

select lives_ok(
  $$
    insert into public.roles (id, organization_id, key, name, is_system)
    values ('44444444-4444-4444-8444-444444444402', '22222222-2222-4222-8222-222222222202', 'closer', 'Closer', false)
  $$,
  'Using the same role key in a different organization (Org B) succeeds'
);

select throws_ok(
  $$
    insert into public.roles (organization_id, key, name, is_system)
    values ('22222222-2222-4222-8222-222222222201', 'closer', 'Duplicate Closer', false)
  $$,
  '23505',
  null,
  'Duplicate role key within the same organization is rejected'
);

-- 5. Membership unique per (organization_id, user_id)
select lives_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '22222222-2222-4222-8222-222222222201',
      '33333333-3333-4333-8333-333333333301',
      '44444444-4444-4444-8444-444444444401',
      'employee',
      'active'
    )
  $$,
  'Inserting first membership for user in Org A succeeds'
);

select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '22222222-2222-4222-8222-222222222201',
      '33333333-3333-4333-8333-333333333301',
      '44444444-4444-4444-8444-444444444401',
      'admin',
      'active'
    )
  $$,
  '23505',
  null,
  'Duplicate membership for same organization and user is rejected'
);

-- 6. audit_logs is append-only (INSERT allowed, UPDATE and DELETE rejected)
select lives_ok(
  $$
    insert into public.audit_logs (id, organization_id, actor_user_id, action, entity_type, entity_id, reason)
    values (
      '55555555-5555-4555-8555-555555555501',
      '22222222-2222-4222-8222-222222222201',
      '33333333-3333-4333-8333-333333333301',
      'org.created',
      'organization',
      '22222222-2222-4222-8222-222222222201',
      'pgTAP append-only verification'
    )
  $$,
  'Inserting into audit_logs succeeds'
);

select throws_ok(
  $$
    update public.audit_logs
    set action = 'tampered'
    where id = '55555555-5555-4555-8555-555555555501'
  $$,
  'P0001',
  'audit_logs is append-only: UPDATE is not permitted',
  'UPDATE on audit_logs is rejected'
);

select throws_ok(
  $$
    delete from public.audit_logs
    where id = '55555555-5555-4555-8555-555555555501'
  $$,
  'P0001',
  'audit_logs is append-only: DELETE is not permitted',
  'DELETE on audit_logs is rejected'
);

select * from finish();
rollback;
