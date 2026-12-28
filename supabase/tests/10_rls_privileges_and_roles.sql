begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(27);

-- Test fixtures (all rolled back at the end of this transaction)
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    'authenticated', 'authenticated', 'realty-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    'authenticated', 'authenticated', 'realty-rep@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Realty Rep"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
    'authenticated', 'authenticated', 'realty-invitee@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Realty Invitee"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'ffffffff-ffff-4fff-8fff-fffffffffff1',
    'authenticated', 'authenticated', 'super-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Platform Admin"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values ('ffffffff-ffff-4fff-8fff-fffffffffff1', 'owner');

insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
values
  (
    '99999999-9999-4999-8999-999999999901',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '99999999-9999-4999-8999-999999999902',
    '11111111-1111-4111-8111-111111111101',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  );

insert into public.audit_logs (organization_id, actor_user_id, action, entity_type, entity_id, reason)
values (
  '11111111-1111-4111-8111-111111111101',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
  'org.seeded', 'organization', '11111111-1111-4111-8111-111111111101', 'Realty log'
);

-- ---------------------------------------------------------------------------
-- A. Employee restrictions & helper checks
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2","role":"authenticated","aal":"aal1"}';

select is(
  public.has_permission('11111111-1111-4111-8111-111111111101', 'leads.read'),
  true,
  'Employee has leads.read permission via sales_executive role'
);
select is(
  public.has_permission('11111111-1111-4111-8111-111111111101', 'org.manage_members'),
  false,
  'Employee does not have org.manage_members permission'
);
select is_empty(
  $$
    update public.organization_memberships
    set portal_type = 'admin',
        role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner')
    where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
    returning 1
  $$,
  'Employee cannot change own role_id or portal_type'
);
select is_empty(
  $$
    update public.organization_memberships
    set status = 'deactivated'
    where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
    returning 1
  $$,
  'Employee cannot change own membership status'
);
select is(
  (select count(*)::int from public.platform_users),
  0,
  'Employee cannot read platform_users'
);
select is(
  (select count(*)::int from public.audit_logs),
  0,
  'Employee cannot read audit_logs'
);
select throws_ok(
  $$
    insert into public.platform_users (user_id, platform_role)
    values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'owner')
  $$,
  '42501', null, 'Normal user cannot INSERT themselves into platform_users'
);

-- ---------------------------------------------------------------------------
-- B. Org admin membership rules (own org vs other org, plus self-escalation guard)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';

select lives_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111101',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
      'employee', 'invited'
    )
  $$,
  'Org admin can add a membership in their own organization'
);
select throws_ok(
  $$
    insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
    values (
      '11111111-1111-4111-8111-111111111102',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'sales_executive'),
      'employee', 'invited'
    )
  $$,
  '42501', null, 'Org admin cannot add a membership in another organization'
);
select throws_ok(
  $$
    update public.organization_memberships
    set role_id = (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner')
    where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  $$,
  'P0001', null, 'Even an org admin cannot change their own role_id'
);
-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)
select throws_ok(
  $$
    select public.log_audit(
      '11111111-1111-4111-8111-111111111101',
      'member.invited',
      'organization_membership',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      null,
      '{"portal_type":"employee"}'::jsonb,
      'Invited sales rep'
    )
  $$,
  '42501', null,
  'Org member can call log_audit for own organization (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated","aal":"aal1"}';
select lives_ok(
  $$
    select public.log_audit(
      '11111111-1111-4111-8111-111111111101',
      'member.invited',
      'organization_membership',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa3',
      null,
      '{"portal_type":"employee"}'::jsonb,
      'Invited sales rep'
    )
  $$,
  'Org member can call log_audit for own organization (SECURITY DEFINER internal check)'
);
set local role authenticated;
select is(
  (
    select count(*)::int
    from public.audit_logs
    where organization_id = '11111111-1111-4111-8111-111111111101'
      and actor_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
      and action = 'member.invited'
  ),
  1,
  'Org admin sees audit_logs written via log_audit with auth.uid() recorded as actor'
);

-- ---------------------------------------------------------------------------
-- C. Platform admin requires aal2 MFA
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal1"}';

select is(public.is_platform_admin(), false, 'Platform user with aal1 is NOT a platform admin');
select is((select count(*)::int from public.organizations), 0, 'Platform user without aal2 reads 0 organizations');
select is((select count(*)::int from public.platform_users), 0, 'Platform user without aal2 reads 0 platform_users');

set local request.jwt.claims = '{"sub":"ffffffff-ffff-4fff-8fff-fffffffffff1","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), true, 'Platform user with aal2 IS a platform admin');
select is((select count(*)::int from public.organizations), 2, 'MFA-verified platform admin can read all organizations');
select is((select count(*)::int from public.platform_users), 1, 'MFA-verified platform admin can read platform_users');

-- ---------------------------------------------------------------------------
-- D. Deactivated membership loses access immediately
-- ---------------------------------------------------------------------------
reset role;
update public.organization_memberships
set status = 'deactivated'
where user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2';

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2","role":"authenticated","aal":"aal1"}';

select is(public.is_member('11111111-1111-4111-8111-111111111101'), false, 'Deactivated member fails is_member()');
select is((select count(*)::int from public.organizations), 0, 'Deactivated member reads 0 organizations');
select is((select count(*)::int from public.roles), 0, 'Deactivated member reads 0 roles');
select is(
  (select count(*)::int from public.profiles where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'),
  0,
  'Deactivated member loses access to former teammates profiles'
);

-- ---------------------------------------------------------------------------
-- E. Role anon reads nothing and cannot execute any public function
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok($$ select 1 from public.organizations limit 1 $$, '42501', null, 'anon cannot read organizations');
select throws_ok($$ select 1 from public.profiles limit 1 $$, '42501', null, 'anon cannot read profiles');
select throws_ok($$ select 1 from public.permissions limit 1 $$, '42501', null, 'anon cannot read permissions');

select is_empty(
  $$
    select p.proname::text
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
    order by p.proname
  $$,
  'No function in public schema is executable by anon'
);

reset role;

select * from finish();
rollback;
