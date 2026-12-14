begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(4);

-- Dynamic check: anon must have zero table grants in information_schema.
select is_empty(
  $$
    select table_name::text || ':' || privilege_type::text
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'anon'
    order by table_name, privilege_type
  $$,
  'Role anon must have no granted privileges on any public table'
);

-- Dynamic check via has_table_privilege across all public tables.
select is_empty(
  $$
    select c.relname::text
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
      and (
        has_table_privilege('anon', c.oid, 'SELECT')
        or has_table_privilege('anon', c.oid, 'INSERT')
        or has_table_privilege('anon', c.oid, 'UPDATE')
        or has_table_privilege('anon', c.oid, 'DELETE')
      )
    order by c.relname
  $$,
  'Role anon must not have SELECT, INSERT, UPDATE, or DELETE privilege on any public table'
);

-- Restricted tables must not allow direct INSERT/UPDATE/DELETE by authenticated.
select is_empty(
  $$
    select table_name::text || ':' || privilege_type::text
    from information_schema.role_table_grants
    where table_schema = 'public'
      and grantee = 'authenticated'
      and table_name in ('audit_logs', 'platform_users', 'permissions')
      and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
    order by table_name, privilege_type
  $$,
  'Role authenticated must not have INSERT/UPDATE/DELETE privileges on audit_logs, platform_users, or permissions'
);

select ok(
  has_table_privilege('authenticated', 'public.organizations', 'SELECT'),
  'Role authenticated has SELECT privilege on public.organizations'
);

select * from finish();
rollback;
