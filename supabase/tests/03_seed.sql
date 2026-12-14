begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(6);

select is(
  (select count(*)::int from public.organizations),
  2,
  'Seed loads exactly 2 test organizations'
);

select is(
  (
    select count(*)::int
    from public.organizations
    where name in ('Test Realty', 'Test Academy')
  ),
  2,
  'Seed includes Test Realty and Test Academy'
);

select is(
  (
    select count(*)::int
    from public.roles r
    join public.organizations o on o.id = r.organization_id
    where o.name = 'Test Realty'
      and r.is_system
  ),
  5,
  'Test Realty has 5 system roles'
);

select is(
  (
    select count(*)::int
    from public.roles r
    join public.organizations o on o.id = r.organization_id
    where o.name = 'Test Academy'
      and r.is_system
  ),
  5,
  'Test Academy has 5 system roles'
);

select is(
  (
    select count(*)::int
    from public.permissions
    where code in (
      'leads.read',
      'leads.write',
      'leads.assign',
      'leads.export',
      'contacts.read',
      'contacts.write',
      'tasks.read',
      'tasks.write',
      'org.manage_members',
      'org.settings',
      'audit.read'
    )
  ),
  11,
  'All 11 base permissions are seeded'
);

select ok(
  (select count(*) from public.role_permissions) >= 40,
  'role_permissions are populated for seeded system roles'
);

select * from finish();
rollback;
