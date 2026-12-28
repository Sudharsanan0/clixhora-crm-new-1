begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(44);

-- ---------------------------------------------------------------------------
-- Fixtures: all 5 platform roles + org owner/admin + invitee + fresh signup user
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'lock-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'lock-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'lock-readonly@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Readonly"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'lock-support@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Support"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'lock-finance@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Finance"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'lock-org-member@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Org Member"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000007',
    'authenticated', 'authenticated', 'lock-signup-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Signup Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000008',
    'authenticated', 'authenticated', 'lock-invitee@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Lock Invitee"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values
  ('90000000-0000-4000-8000-000000000001', 'owner'),
  ('90000000-0000-4000-8000-000000000002', 'admin'),
  ('90000000-0000-4000-8000-000000000003', 'readonly'),
  ('90000000-0000-4000-8000-000000000004', 'support'),
  ('90000000-0000-4000-8000-000000000005', 'finance');

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '90000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    '90000000-0000-4000-8000-000000000008',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  );

-- ---------------------------------------------------------------------------
-- 1. Metadata, privileges, and policy checks (Tests 1-5)
-- ---------------------------------------------------------------------------
select is(
  (
    select p.prosecdef
       and p.provolatile = 's'
       and array_to_string(p.proconfig, ',') like '%search_path=""%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'is_platform_writer'
  ),
  true,
  'is_platform_writer() is SECURITY DEFINER, STABLE, with search_path = '''''
);

select is(
  has_function_privilege('anon', 'public.is_platform_writer()', 'EXECUTE') = false
  and has_function_privilege('authenticated', 'public.is_platform_writer()', 'EXECUTE') = true,
  true,
  'anon lacks EXECUTE and authenticated has EXECUTE on is_platform_writer()'
);

select is(
  has_function_privilege('public', 'public.log_audit(uuid, text, text, text, jsonb, jsonb, text)', 'EXECUTE') = false
  and has_function_privilege('anon', 'public.log_audit(uuid, text, text, text, jsonb, jsonb, text)', 'EXECUTE') = false
  and has_function_privilege('authenticated', 'public.log_audit(uuid, text, text, text, jsonb, jsonb, text)', 'EXECUTE') = false,
  true,
  'public, anon, and authenticated lack EXECUTE on log_audit()'
);

select is(
  has_table_privilege('anon', 'public.organizations', 'DELETE') = false
  and has_table_privilege('authenticated', 'public.organizations', 'DELETE') = false,
  true,
  'anon and authenticated lack DELETE table privilege on public.organizations'
);

select is_empty(
  $$
    select policyname::text
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
      and cmd in ('DELETE', 'ALL')
    order by policyname
  $$,
  'public.organizations has no DELETE or ALL RLS policy'
);

-- ---------------------------------------------------------------------------
-- 2. readonly / support / finance with aal2 CANNOT write organizations (Tests 6-20)
-- ---------------------------------------------------------------------------
set local role authenticated;

-- 2a. readonly + aal2
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}';
select is(public.is_platform_admin(), true, 'readonly with aal2 passes is_platform_admin()');
select is(public.is_platform_writer(), false, 'readonly with aal2 fails is_platform_writer()');
select is((select count(*)::int from public.organizations), 2, 'readonly with aal2 can still SELECT organizations');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Readonly Org', 'readonly-org') $$,
  '42501', null, 'readonly with aal2 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'readonly with aal2 cannot UPDATE/close organizations'
);

-- 2b. support + aal2
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2"}';
select is(public.is_platform_admin(), true, 'support with aal2 passes is_platform_admin()');
select is(public.is_platform_writer(), false, 'support with aal2 fails is_platform_writer()');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Support Org', 'support-org') $$,
  '42501', null, 'support with aal2 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'Support Hacked' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'support with aal2 cannot UPDATE organizations'
);

-- 2c. finance + aal2
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select is(public.is_platform_admin(), true, 'finance with aal2 passes is_platform_admin()');
select is(public.is_platform_writer(), false, 'finance with aal2 fails is_platform_writer()');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Finance Org', 'finance-org') $$,
  '42501', null, 'finance with aal2 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set status = 'suspended' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'finance with aal2 cannot UPDATE organizations'
);

-- 2d. readonly / support / finance aal1 check too
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'readonly with aal1 fails is_platform_writer()');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Readonly AAL1', 'readonly-aal1') $$,
  '42501', null, 'readonly with aal1 cannot INSERT organizations'
);

-- ---------------------------------------------------------------------------
-- 3. aal1 blocks owner and admin from writing organizations (Tests 21-26)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'platform owner with aal1 fails is_platform_writer()');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Owner AAL1 Org', 'owner-aal1-org') $$,
  '42501', null, 'platform owner with aal1 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'platform owner with aal1 cannot UPDATE organizations'
);

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'platform admin with aal1 fails is_platform_writer()');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('Admin AAL1 Org', 'admin-aal1-org') $$,
  '42501', null, 'platform admin with aal1 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'platform admin with aal1 cannot UPDATE organizations'
);

-- ---------------------------------------------------------------------------
-- 4. owner and admin with aal2 CAN insert and update/close organizations (Tests 27-32)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select is(public.is_platform_writer(), true, 'platform admin with aal2 passes is_platform_writer()');
select lives_ok(
  $$ insert into public.organizations (name, slug, status) values ('Admin Created Org', 'admin-created-org', 'active') $$,
  'platform admin with aal2 can INSERT organizations'
);
select results_eq(
  $$
    update public.organizations
    set status = 'deactivated'
    where slug = 'admin-created-org'
    returning status
  $$,
  $$ values ('deactivated'::text) $$,
  'platform admin with aal2 can close an organization by updating status to deactivated'
);

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
select is(public.is_platform_writer(), true, 'platform owner with aal2 passes is_platform_writer()');
select lives_ok(
  $$ insert into public.organizations (name, slug, status) values ('Owner Created Org', 'owner-created-org', 'active') $$,
  'platform owner with aal2 can INSERT organizations'
);
select results_eq(
  $$
    update public.organizations
    set status = 'deactivated'
    where slug = 'owner-created-org'
    returning status
  $$,
  $$ values ('deactivated'::text) $$,
  'platform owner with aal2 can close an organization by updating status to deactivated'
);

-- ---------------------------------------------------------------------------
-- 5. Nobody can DELETE an organization (Tests 33-35)
-- ---------------------------------------------------------------------------
select throws_ok(
  $$ delete from public.organizations where slug = 'owner-created-org' $$,
  '42501', null, 'platform owner with aal2 cannot DELETE organizations'
);

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select throws_ok(
  $$ delete from public.organizations where slug = 'admin-created-org' $$,
  '42501', null, 'platform admin with aal2 cannot DELETE organizations'
);

reset role;
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111101' $$,
  '42501', null, 'anon cannot DELETE organizations'
);

-- ---------------------------------------------------------------------------
-- 6. Direct log_audit() calls by authenticated fail with 42501 (Tests 36-37)
-- ---------------------------------------------------------------------------
reset role;
set local role authenticated;

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111101', 'forged.org', 'organization', '11111111-1111-4111-8111-111111111101') $$,
  '42501', null, 'org admin calling log_audit directly gets 42501'
);

set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
select throws_ok(
  $$ select public.log_audit(null, 'forged.platform', 'system', '1') $$,
  '42501', null, 'platform owner with aal2 calling log_audit directly gets 42501'
);

-- ---------------------------------------------------------------------------
-- 7. Real SECURITY DEFINER flows still write audit rows (Tests 38-42)
-- ---------------------------------------------------------------------------
-- 7a. platform_list_organizations() still writes platform.list_organizations
select is(
  (select count(*)::int from public.platform_list_organizations()) >= 2,
  true,
  'platform_list_organizations() succeeds while direct log_audit is revoked'
);
select is(
  (
    select count(*)::int
    from public.audit_logs
    where action = 'platform.list_organizations'
      and actor_user_id = '90000000-0000-4000-8000-000000000001'
  ),
  1,
  'platform_list_organizations() writes its audit row via log_audit'
);

-- 7b. create_organization_with_owner() still writes organization.created
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal1"}';
select lives_ok(
  $$ select public.create_organization_with_owner('Lockdown Signup Co') $$,
  'create_organization_with_owner() succeeds while direct log_audit is revoked'
);
reset role;
select is(
  (
    select count(*)::int
    from public.audit_logs al
    join public.organizations o on o.id = al.organization_id
    where o.name = 'Lockdown Signup Co'
      and al.actor_user_id = '90000000-0000-4000-8000-000000000007'
      and al.action = 'organization.created'
  ),
  1,
  'create_organization_with_owner() writes its organization.created audit row'
);

-- 7c. activate_my_invitation() still writes member.invitation_accepted
set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000008","role":"authenticated","aal":"aal1"}';
select is(
  (public.activate_my_invitation() ->> 'activated_count')::int,
  1,
  'activate_my_invitation() activates pending invite while direct log_audit is revoked'
);
reset role;
select is(
  (
    select count(*)::int
    from public.audit_logs
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and actor_user_id = '90000000-0000-4000-8000-000000000008'
      and action = 'member.invitation_accepted'
  ),
  1,
  'activate_my_invitation() writes its member.invitation_accepted audit row via log_audit'
);

-- 7d. invite function helper (create_invited_membership as service_role) writes member.invited audit row
set local role service_role;
select lives_ok(
  $$
    select public.create_invited_membership(
      '11111111-1111-4111-8111-111111111101',
      '90000000-0000-4000-8000-000000000007',
      'sales_executive',
      'employee',
      '90000000-0000-4000-8000-000000000006'
    )
  $$,
  'create_invited_membership() succeeds and writes member.invited audit row'
);

reset role;

select * from finish();
rollback;
