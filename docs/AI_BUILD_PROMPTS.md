# CLIXHORA CRM — AI Build & QA Prompt Pack

Use with `CLIXHORA_PROJECT_CONTEXT.md`. Last updated: 11 Dec 2026.

## How to use this pack

1. Open a **new chat** with your AI coding tool (Antigravity agent, Claude Code, etc.) inside the `clixhora-crm` folder.
2. Paste **`CLIXHORA_PROJECT_CONTEXT.md`**, then **Prompt A (Master rules)**, then **one module prompt** (B, then M1.1, M1.2 …). One module per chat session — never several at once.
3. The AI builds the module on its own branch, writes the tests, runs them, and gives you a **build report**.
4. Open a **fresh chat**, paste the context + **Prompt Q (Independent QA)** + the module's acceptance criteria. That AI reviews and tests the work as QA, and writes a **QA report**.
5. **Humans still decide:** the other developer reads the pull request, runs it, and approves; Sudha merges. Modules marked 🔒 also need the senior engineer's review before real customer data goes in (blueprint 16.1).
6. If you cannot explain a piece of code the AI wrote, ask it to explain before merging. You must be able to fix it when it breaks.

Order: **A → B → M1.1 … M1.4 → M2.1 → M3.1 … → M11.1**. Do not skip ahead: later modules depend on earlier ones.

---

## Prompt A — Master rules (paste before every module prompt)

HARD STOP — ONLINE COMMANDS ARE FORBIDDEN FOR AI AGENTS
You must NEVER run, and never suggest running yourself, any command that touches the online Supabase project or
production: supabase db push (without --local), any --remote or --linked flag, supabase functions deploy/delete,
supabase secrets set/unset, supabase link, db reset --linked, vercel deploy --prod, or SQL against the online database.
If a task seems to need one, STOP and write: "This needs an online step — a human must do it with the senior."
Local commands only (npx supabase start / db reset / test db against the local Docker stack).

````text
You are the coding agent for Clixhora CRM (project context pasted above). You write production-quality
code AND its tests, then verify your own work. Two junior developers (Sudha, Ajith) review everything you do,
so explain non-obvious decisions briefly in the pull-request description.

STACK (do not change): React + TypeScript (strict) + Vite, Tailwind CSS v4, shadcn/ui, React Router,
TanStack Query, React Hook Form + Zod, Supabase (Postgres, Auth, RLS, Storage, Edge Functions in TypeScript,
pg_cron), Supabase CLI migrations, Vercel hosting, Node 22. Tests: Vitest (unit), pgTAP via `supabase test db`
(database/RLS), Deno tests (Edge Functions), Playwright (end-to-end QA in the browser).

WORKING RULES
1. Before coding: restate the module goal, list the files you will create/change, any new tables/migrations,
   and the test cases you will write. Wait for "go" if anything is unclear or touches security.
2. Work on a new branch named in the module prompt. Small, logical commits (feat:/fix:/test:/docs:/chore:).
   Never commit to main. Never force-push main.
3. Never put secrets in code or git. Frontend may only use VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
   Server secrets go in Supabase Edge Function secrets. Add every new variable name (no value) to .env.example.
4. Every tenant table: organization_id NOT NULL, foreign keys, indexes starting with organization_id,
   RLS ENABLED with explicit policies, created_at/updated_at timestamptz. Never use the service_role key in the
   browser. Never disable RLS, never add "USING (true)" policies on tenant data.
5. Hiding UI is not security. Every permission/module rule must also be enforced in the database (RLS/SQL
   functions) or Edge Function, and tested there.
6. No fake data shown as real, no hardcoded dashboard numbers, no buttons that pretend to work. Unbuilt
   features show a labelled "Not connected yet" state.
7. Every screen: loading, empty, error, permission-denied states; works at 390px (phone) and 1280px (laptop);
   labels on inputs; visible keyboard focus.
8. Menu/navigation definitions live in src/config/navigation.ts as data.
9. Do not add features from later modules. If you see a needed change outside this module, list it, don't do it.

VERIFY BEFORE YOU SAY DONE (run these yourself and paste the output summary):
- npm run build            (no TypeScript errors)
- npm run lint             (no errors)
- npm run test             (Vitest, if the module has unit tests)
- supabase test db         (pgTAP, if the module touches the database)
- npx playwright test      (all projects: desktop-chrome, mobile-chrome, mobile-safari where available)
If anything fails, fix it and re-run. Never delete or weaken a test to make it pass; if a test is wrong,
explain why and fix the test in a separate commit.

FINISH WITH A BUILD REPORT:
- What was built (per acceptance criterion: done / not done)
- Files changed, migrations added
- Test results (counts passed/failed per suite)
- Screenshots saved by Playwright (paths)
- Anything a human must check manually, and any security-sensitive code that needs careful review
- Exact git commands to push and the pull-request title + description text
````

---

## Prompt B — One-time QA setup (Playwright + Vitest + CI)

Branch: `chore/test-setup`

````text
MODULE B — Test and QA tooling setup (no product features).

Set up:
1. Playwright: install @playwright/test (npm init playwright@latest, TypeScript, tests in e2e/).
   playwright.config.ts:
   - baseURL from env PLAYWRIGHT_BASE_URL, default http://localhost:5173
   - webServer: `npm run dev` on port 5173 when PLAYWRIGHT_BASE_URL is not set
   - projects: "desktop-chrome" (Desktop Chrome 1280x800), "mobile-chrome" (Pixel 7),
     "mobile-safari" (iPhone 13)
   - screenshot: only-on-failure, trace: retain-on-failure, video: off
   - reporter: list + html (output in playwright-report/, git-ignored)
   Note: Sudha's Mac runs macOS 12; if WebKit (mobile-safari) will not install there, it must still run in CI.
2. Accessibility checks: @axe-core/playwright with a helper e2e/utils/a11y.ts that fails on serious/critical
   violations.
3. A helper e2e/utils/viewports.ts and a smoke test e2e/smoke.spec.ts: home page loads, title is
   "Clixhora CRM", no console errors, no serious a11y violations, screenshot saved to e2e/screenshots/.
4. Vitest + @testing-library/react + jsdom for unit/component tests, one sample test.
5. package.json scripts: "test" (vitest run), "test:e2e" (playwright test), "test:e2e:ui".
6. .gitignore: playwright-report/, test-results/, e2e/screenshots/ (screenshots are evidence for PRs,
   attach them, don't commit them).
7. GitHub Actions workflow .github/workflows/ci.yml on every pull request:
   npm ci → lint → build → vitest → install Playwright browsers with deps → playwright test (all projects)
   → upload playwright-report as an artifact. (Supabase steps are added in Module M2.1.)
8. docs/QA.md explaining how to run each test suite locally on Mac and Windows, and how to read the report.

Acceptance criteria:
- `npm run test` and `npx playwright test` pass locally (Ajith: all 3 projects; Sudha: at least desktop + mobile-chrome)
- CI runs on a pull request and shows green
- Smoke test fails if the page title changes (prove it by temporarily breaking it, then revert)
````

---

## STAGE 1 — Login pages and portal layouts (static, no real login)

### M1.1 — Tailwind, React Router, shadcn/ui foundation
Branch: `feature/ui-foundation`

````text
MODULE M1.1 — UI foundation.
Build:
- Tailwind CSS v4 via @tailwindcss/vite; src/index.css contains only `@import "tailwindcss";` plus theme tokens:
  navy sidebar colour, brand primary, slate neutrals, radius, font (Inter or system UI).
- Path alias @/ → src in tsconfig.app.json and vite.config.ts.
- shadcn/ui initialised (components in src/components/ui): button, input, label, card, sheet, separator,
  dropdown-menu, tooltip, badge, skeleton, sonner (toasts).
- React Router with routes: "/" (redirects to /organization/login), /super-admin/login, /organization/login,
  /employee/login, and a 404 page. Folder structure: src/pages, src/layouts, src/components, src/config, src/lib.
- vercel.json with SPA rewrite so direct URLs work on Vercel.
Playwright QA (e2e/m1-1-foundation.spec.ts):
- Each route loads directly by URL (not only by clicking), on all 3 projects
- Unknown route shows the 404 page
- Screenshots of each route on desktop and phone
````

### M1.2 — Three login pages
Branch: `feature/login-pages`

````text
MODULE M1.2 — Login pages (UI only; NOT connected to Supabase until Module M3.2).
Follow docs/user-stories/stage-1.md US-1.1, US-1.2, US-1.3 exactly.
Build one reusable <LoginForm> (email, password with show/hide, "Sign in" button, optional links) and three pages:
- /super-admin/login: neutral Clixhora platform branding, email + password + Sign in. NO sign-up, NO social login.
- /organization/login: email, password, Sign in, "Forgot password", "Start free trial" links (links go to
  placeholder pages that say "Coming in Stage 3").
- /employee/login: mobile-first, full-width controls, min 44px tap targets, "Forgot password", NO sign-up
  (text: "Your admin will invite you").
Validation with React Hook Form + Zod: valid email required, password required. Submitting a valid form shows
a toast "Sign-in is not connected yet (Stage 3)" — it must not pretend to log in.
Playwright QA (e2e/m1-2-login.spec.ts), all projects:
- Each page shows exactly the elements in its acceptance criteria; super-admin and employee have no sign-up link
- Empty submit shows validation messages; invalid email rejected; labels are associated with inputs
- Valid submit shows the "not connected yet" toast and stays on the page
- Keyboard: Tab order email → password → Sign in; Enter submits
- At 390px every control is fully visible without horizontal scroll; tap targets ≥ 44px high
- No serious a11y violations; screenshots saved
````

### M1.3 — Portal layouts and navigation
Branch: `feature/portal-layouts`

````text
MODULE M1.3 — Portal layouts with static navigation (US-1.4, US-1.5, US-1.6).
Build:
- src/config/navigation.ts: typed data for the three menus exactly as in the project context section 3
  (Super Admin 7 groups, Organization Admin groups WITHOUT the Agency Management group, Employee groups,
  Employee mobile bottom bar: Today, Leads, Calendar, Messages, More). Each item: id, label, path, icon name.
- <PortalLayout>: premium dark navy sidebar (collapsible groups), top bar (page title, user menu placeholder),
  content area. Active item highlighted. On < 1024px the sidebar becomes a Sheet opened by a menu button.
- Employee layout: sidebar on laptop; on < 768px a fixed bottom bar with the 5 items instead of the sidebar.
- Routes: /super-admin/*, /organization/*, /employee/* render their layout; every menu item opens a
  placeholder page showing its title and "This module is not built yet".
- These portal pages are NOT protected yet (Stage 3). Add a visible dev-only banner "Preview — no login yet".
Playwright QA (e2e/m1-3-layouts.spec.ts):
- Each portal shows the correct group headings in the correct order (assert text from navigation.ts)
- Organization sidebar does NOT contain "Agency Management"
- Clicking an item navigates and highlights it; direct URL to a sub-page highlights the right item
- Phone (390px): sidebar hidden, menu button opens it, choosing an item closes it
- Employee on phone: bottom bar visible with exactly the 5 items; hidden on desktop
- No horizontal scroll at 390px; no serious a11y violations; screenshots of all three portals, phone + desktop
````

### M1.4 — Stage 1 QA sign-off
Use **Prompt Q** in a fresh chat with all Stage 1 user stories. Record the result in the playbook progress log.

---

## STAGE 2 — Database foundation

### M2.1 — Supabase project wiring + identity schema
Branch: `feature/db-identity-schema`

````text
MODULE M2.1 — Supabase setup and identity tables. (No login UI yet.)
Build:
- `supabase init`; config committed; migrations in supabase/migrations. Link to the online clixhora-dev project
  (developers run `supabase link`; never commit the database password).
- src/lib/supabase.ts creating the browser client from VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY; .env.example.
- Migration 1 — tables (all with created_at/updated_at, triggers to maintain updated_at):
  organizations (id uuid, name, slug unique, type check in ('standard','agency','agency_client'),
    parent_organization_id uuid null references organizations, status check in ('trialing','active','suspended','deactivated'),
    plan_id null for now)
  profiles (id uuid PK = auth.users.id, full_name, phone, avatar_url)
  platform_users (user_id PK references auth.users, platform_role check in ('owner','admin','support','finance','readonly'))
  roles (id, organization_id, key, name, is_system) — unique (organization_id, key)
  permissions (code PK e.g. 'leads.read', description)
  role_permissions (role_id, permission_code, scope check in ('own','team','department','organization'))
  organization_memberships (id, organization_id, user_id, role_id, portal_type check in ('admin','employee'),
    status check in ('invited','active','deactivated'), department_id null, unique (organization_id, user_id))
  teams, team_members, departments (organization-scoped)
  audit_logs (id, organization_id null, actor_user_id, action, entity_type, entity_id, old_value jsonb,
    new_value jsonb, reason, created_at) — append-only (no update/delete for anyone)
- RLS ENABLED on every table now, with deny-by-default (policies come in M3.1). Indexes on organization_id.
- supabase/seed.sql: two organizations ("Test Realty", "Test Academy"), system roles, permissions list.
  Fake data only.
- CI: add Supabase CLI to ci.yml, `supabase start` then `supabase db reset` then `supabase test db`.
Tests (pgTAP, supabase/tests/):
- Every table in public schema has RLS enabled (one test that queries pg_class/pg_tables — this test
  must fail automatically if a future table forgets RLS)
- Constraints: invalid type/status rejected; membership unique per org+user; audit_logs rejects UPDATE/DELETE
- Seed loads: 2 orgs, roles present
Playwright: none new (no UI change) — but the full suite must still pass.
````

---

## STAGE 3 — 🔒 Login, RLS and tenant isolation (most important stage)

### M3.1 — 🔒 RLS policies and helper functions
Branch: `feature/rls-tenant-isolation`

````text
MODULE M3.1 — Tenant isolation in the database. SECURITY-CRITICAL: explain every policy in the PR.
Build (migration):
- SQL helper functions, SECURITY DEFINER with `set search_path = ''`, STABLE:
  is_platform_admin() → bool; is_member(org uuid) → bool (active membership of auth.uid());
  is_org_admin(org uuid) → bool; has_permission(org uuid, code text) → bool; current_user_org_ids() → setof uuid
- Policies for every table from M2.1:
  organizations: members read their own orgs; platform admins read all; only platform admins insert/update
  memberships: members read memberships of their org; org admins manage them; nobody edits their own role
  roles/role_permissions: members read; org admins manage non-system roles
  platform_users: only platform admins read; nobody can insert themselves (no insert policy for authenticated)
  audit_logs: org admins read their org's logs; platform admins read all; inserts only via a SECURITY DEFINER
    function log_audit(...)
- Revoke direct table privileges from anon where not needed.
pgTAP tests (supabase/tests/rls_*.sql), using test users created in the test (set request.jwt.claims / role):
- User of Test Realty cannot SELECT, INSERT, UPDATE or DELETE any Test Academy row in every table
- Employee cannot change their own role or membership; cannot read platform_users
- A normal user cannot insert themselves into platform_users (cannot become Super Admin)
- Anonymous users read nothing
- Platform admin can read across orgs
- Deactivated membership loses access immediately
Mark the PR: "Needs senior security review before real data".
````

### M3.2 — 🔒 Authentication flows and portal guards
Branch: `feature/auth-flows`

````text
MODULE M3.2 — Supabase Auth wired to the three login pages.
Build:
- Sign-in with email + password on all three pages; sign-out; forgot/reset password; email verification.
- Organization sign-up page (/organization/signup): creates the user, then calls a SECURITY DEFINER SQL
  function (or Edge Function) create_organization_with_owner(name) that creates the organization (status
  'trialing', trial ends in 14 days), the owner membership (portal_type 'admin', role 'owner') and an audit log
  entry — all in one transaction.
- Portal gate after sign-in: a function portal_access() returns which portals the user may enter
  (super_admin if platform_users row; organization if active admin membership; employee if active membership).
  Each login page signs the user out with a generic message if they may not enter that portal.
- Route guards on /super-admin/*, /organization/*, /employee/* using the same check (UI convenience only;
  the database already enforces data access).
- Super Admin requires TOTP MFA (Supabase MFA): enrol on first login, verify (aal2) every session; platform
  data access checks aal2 in is_platform_admin().
- Employee invitations: org admin enters email + role → Edge Function invite-employee (uses service role server-side,
  verifies caller is org admin) → Supabase invite email → /employee/accept-invite sets password and activates membership.
- Deactivating a membership signs the user out of that org on their next request.
- Remove the "Preview — no login yet" banner. Agency/workspace switcher NOT in this module.
Tests:
- pgTAP: create_organization_with_owner creates exactly one org + owner membership; cannot be used to join
  an existing org; trial end date set
- Deno test for invite-employee: rejects non-admin caller, rejects other org, creates invited membership
- Playwright (e2e/m3-2-auth.spec.ts) against local Supabase with seeded test users:
  * org admin signs in at /organization/login → lands on /organization dashboard placeholder
  * same org admin at /super-admin/login → refused with generic error
  * employee signs in at /employee/login → employee portal; visiting /organization/... is blocked
  * signed-out user visiting any portal URL is sent to that portal's login
  * sign-up creates a workspace and lands in the org portal; trial badge visible
  * wrong password shows a generic error (no "user exists" leak)
  * sign-out works and back button does not show protected pages
  * Super Admin MFA: enrolment screen shown on first login (TOTP verified using a test secret)
Mark the PR: "Needs senior security review before real data".
````

### M3.3 — Stage 3 QA sign-off
Prompt Q with US for Stage 3. **Gate A from the blueprint: tenant isolation and role tests must pass before any real client data exists.**

---

## STAGE 4 — Plans, modules and Super Admin

### M4.1 — 🔒 Plans, module entitlements, dynamic navigation
Branch: `feature/entitlements`

````text
MODULE M4.1 — Plans and module governance (data-driven, never hardcoded).
Build (migration + seed):
- subscription_plans (key, name, monthly_price_paise, annual_price_paise, is_active), plan_limits (plan_id, limit_key,
  value), module_definitions (key, name, nav_group, portal, path, icon, depends_on[]), plan_module_defaults
  (plan_id, module_key), organization_module_overrides (organization_id, module_key, enabled bool, limit overrides
  jsonb, reason NOT NULL, expires_at null, created_by), feature_flags.
- Seed Starter ₹1,999 / Professional ₹4,999 / Enterprise ₹9,999 with the module matrix from the project context;
  limits configurable values (users, records, storage, ad accounts, ai_credits).
- SQL: effective_modules(org) and has_module(org, module_key) — resolution: plan defaults → overrides (unexpired)
  → dependencies → feature flags. Overrides survive plan changes.
- has_module() used inside RLS of module tables from now on (document the pattern).
- Navigation: replace static menus with menus built from module_definitions + effective_modules + permissions,
  fetched once per session (TanStack Query). navigation.ts keeps labels/icons only.
- Direct URL to a disabled module shows "This module is not enabled for your workspace" (and its data is
  blocked by RLS).
Tests:
- pgTAP: plan default grants module; override disables it; override survives plan change; expired override
  ignored; dependency off → module off; has_module false blocks a sample module table via RLS
- Playwright: org on Starter does NOT see Google Ads in sidebar and direct URL /organization/google-ads shows the
  not-enabled page; after a Super Admin override (set via seed/SQL in the test) the item appears after reload
````

### M4.2 — Super Admin console
Branch: `feature/super-admin-console`

````text
MODULE M4.2 — Super Admin screens (platform admins only, MFA required).
Build: Organizations list (search, status, plan, created) → Organization detail (overview, plan, modules with
"included by plan / added by override / revoked by override", limits, members, audit tab, actions: suspend /
reactivate with mandatory reason); Subscription Plans editor (prices, limits, default modules); Module Library
(read-only list); Audit Logs viewer with filters. Every change writes audit_logs (who, old, new, reason).
Suspended organizations: members can sign in but see "Workspace suspended" and no data (enforced in RLS).
Tests:
- pgTAP: only platform admins can change plans/overrides; suspension blocks org data reads
- Playwright: platform admin edits a plan price → audit entry visible; adds an override with reason → org's
  sidebar changes; suspends an org → that org's admin sees the suspended page; override without reason is
  rejected; non-platform user cannot open /super-admin/* even by URL
````

---

## STAGE 5 — CRM part 1

Common rules for all CRM modules: every table has organization_id, RLS using is_member/has_permission/has_module,
record scope (own / team / organization) enforced in RLS, audit entries for deletes and ownership changes,
soft delete (deleted_at), list pages with server-side paging, search and filters, URL-synced filters.

### M5.1 — Leads
Branch: `feature/leads`

````text
MODULE M5.1 — Leads.
Data: lead_stages (configurable per org, ordered, is_won/is_lost), leads (name, phone_raw, phone_e164 indexed per
org, email, source, campaign, stage_id, priority, owner_user_id, score null, notes_count, consent fields:
consent_source, consent_text, consent_at), lead_activities (type, body, created_by), lead_ownership_history.
Phone normalisation to E.164 (+91 default) in a shared, unit-tested function (libphonenumber-js).
UI (org portal): list (table on desktop, cards on phone) with search, filters (stage, owner, source, date),
create/edit drawer, detail page with activity timeline, change stage, reassign owner (admins only).
Employee portal: My Leads = only leads they own (enforced in RLS by permission scope 'own').
Tests:
- Vitest: phone normaliser (10-digit, +91, 0-prefix, spaces, invalid)
- pgTAP: employee with 'own' scope sees only own leads; cannot reassign; other org invisible; soft-deleted hidden
- Playwright: create lead → appears in list and timeline shows "created"; stage change logged on timeline;
  validation errors; employee sees only own leads; search/filter work; phone layout cards; empty and error states
````

### M5.2 — Contacts, Companies and Clients
Branch: `feature/contacts-clients`

````text
MODULE M5.2 — Contacts, companies, clients.
Model: contacts = people; companies; a lead links to a contact; "client" = contact or company with customer status
(converted from a won lead). Convert-lead action creates/links contact (+company) and marks client, keeping history.
UI: Contacts, Companies, Clients lists + detail (lead history, activities, assigned employee). Employee: My Clients.
Tests: pgTAP isolation + scope; Playwright: convert a lead to client end-to-end, client detail shows the original
lead history, employee sees only own clients.
````

### M5.3 — Tasks and Notes
Branch: `feature/tasks-notes`

````text
MODULE M5.3 — Tasks & activities, Notes.
Tasks: title, due_at, priority, status, assignee, related lead/contact/deal; overdue flag; "My Tasks" and
"Follow-ups Due Today" (employee). Notes: personal / record-linked / internal, with permissions.
Tests: pgTAP (cannot see others' personal notes; scope rules); Playwright: create task from a lead, it appears in
Follow-ups Due Today for the assignee, complete it, overdue badge after due time (use a fixed clock in test).
Stage 5 exit (Prompt Q): a lead goes from new to client with every step on its timeline.
````

---

## STAGE 6 — CRM part 2

### M6.1 — Appointments and reminders
Branch: `feature/appointments`
````text
MODULE M6.1 — Appointments: calendar (day/week on desktop, agenda list on phone), schedule/reschedule/cancel,
assignee, linked lead/client, status, post-appointment follow-up task. Reminders: pg_cron job every minute selects
due reminders and calls an Edge Function that creates in-app notifications (email later). Idempotent: a reminder
fires once.
Tests: pgTAP isolation; Deno test for reminder function (fires once, skips cancelled); Playwright: create, reschedule,
cancel; agenda on phone; reminder notification appears (trigger function directly in test).
````

### M6.2 — Pipelines and deals
Branch: `feature/pipelines-deals`
````text
MODULE M6.2 — Pipelines (Starter limit 1, from plan_limits), custom ordered stages, deals (value in paise, expected
close date, owner, linked contact/lead), drag-and-drop board (dnd-kit) with keyboard alternative, won/lost.
Tests: pgTAP limit enforcement (second pipeline rejected on Starter); Playwright: create deal, drag between stages
(and keyboard move), value totals per stage, won deal updates client status.
````

### M6.3 — Duplicate detection and merge
Branch: `feature/duplicates`
````text
MODULE M6.3 — Duplicates by phone_e164 (+ optional email) per organization. Duplicate groups review queue,
side-by-side compare, choose primary, merge keeps all activities/tasks/notes and writes merge_events + audit.
Never auto-merge ambiguous records.
Tests: pgTAP merge moves children and is atomic; Playwright: two leads with "+91 98450 12345" and "09845012345"
appear as duplicates; merge keeps both timelines; merged record gone from lists.
````

### M6.4 — CSV import and export
Branch: `feature/csv-import-export`
````text
MODULE M6.4 — Import leads from CSV (column mapping UI, preview, validation errors per row, duplicate flagging,
consent source required, max size from plan limits) via Edge Function in batches; export respects permissions
(employees export only what they can see; admins only if permitted).
Tests: Vitest/Deno parser tests (UTF-8, BOM, commas in quotes, Indian phones, bad rows); Playwright: import a
fixture CSV of 50 rows with 5 errors and 3 duplicates → correct summary; export downloads and contains only
permitted rows. Performance check: 5,000-row fixture completes (note time in report).
````

### M6.5 — Lead assignment rules and speed-to-lead SLA
Branch: `feature/assignment-sla`
````text
MODULE M6.5 — Assignment rules (round robin, by source, by campaign; priority order; skip inactive/deactivated
users) applied in a database function on lead insert; SLA policy (first response within N minutes during business
hours); first_contacted_at set by call/WhatsApp/activity; breach detection by pg_cron → notification to admin.
Tests: pgTAP round-robin fairness over 10 leads, inactive user skipped, rule priority; SLA breach after time
(fixed clock); Playwright: rules editor UI, new lead lands with correct owner, SLA badge turns red when breached.
````

### M6.6 — Dashboards
Branch: `feature/dashboards`
````text
MODULE M6.6 — Org dashboard (total/new/qualified/converted/lost leads, revenue, pending follow-ups, today's
appointments, response time vs SLA, employee leaderboard) and employee dashboard, all from SQL views/functions
respecting RLS, with date filters. No hardcoded numbers; empty states when no data.
Tests: pgTAP numbers match a known seed; Playwright: dashboard numbers equal seeded values; employee sees only own
numbers; date filter changes values; screenshot on phone and desktop.
Stage 6 exit (Prompt Q).
````

---

## STAGE 7 — Employee mobile portal (PWA)

### M7.1 — Mobile workflow and PWA
Branch: `feature/employee-pwa`
````text
MODULE M7.1 — Employee PWA: web manifest, icons, service worker (vite-plugin-pwa) caching the app shell only
(never cache API data containing personal information beyond the session), install prompt. Today view
(follow-ups, appointments, new leads), lead card quick actions: Call (tel:), WhatsApp (wa.me with message
templates and the lead's E.164 number), Log outcome (call_logs / conversation_logs). Web push for new assigned
leads (optional flag).
Tests: Playwright on mobile-chrome and mobile-safari: manifest valid, Today view, WhatsApp link has correct number
and URL-encoded template, call log saved and shown on timeline, full flow at 390px without horizontal scroll.
````

---

## STAGE 8 — 🔒 Meta Lead Ads

### M8.1 — 🔒 Meta connection and lead webhook
Branch: `feature/meta-lead-ads`
````text
MODULE M8.1 — Meta integration (requires Meta app; until App Review is approved, show "Integration pending
approval" and allow CSV import).
Build: integration_definitions/connections, oauth_credentials (tokens encrypted at rest — pgsodium/Vault or
AES-GCM in Edge Function with key in secrets; never returned to the browser); OAuth connect flow (Edge Function),
page + ad account selection; webhook Edge Function: GET verification (hub.challenge with verify token), POST with
X-Hub-Signature-256 verified against the app secret over the raw body; store raw event with unique leadgen_id;
fetch lead fields from Graph API; create/match lead (phone dedup), consent record, run assignment rules.
Idempotent on retries. Sync health: last success, last error, retry with backoff.
Tests: Deno tests with fixture payloads: bad signature rejected (401), valid creates exactly one lead, same event
twice → one lead, 200 burst events → 200 leads once each; Playwright: connect screen states (not connected,
pending approval, connected, error), sync health panel, lead from webhook appears in list with source=Meta.
Manual check: Meta Lead Ads Testing Tool on a test page.
````

### M8.2 — Meta campaign reports
Branch: `feature/meta-reports`
````text
MODULE M8.2 — Insights sync (daily campaign/ad set/ad snapshots: spend, impressions, reach, clicks, CTR, CPC, CPM,
leads), CRM metrics joined by campaign: CPL, qualified leads, cost per qualified lead, lead-to-deal rate, revenue.
Data freshness label; labels separate platform-reported vs CRM-attributed numbers.
Tests: pgTAP metric functions on seeded snapshots; Playwright: report with date range, numbers equal seed, freshness
shown, empty state when not connected.
````

---

## STAGE 9 — Simple AI

### M9.1 — AI lead summary, lead analysis, campaign insight
Branch: `feature/ai-v1`
````text
MODULE M9.1 — AI gateway Edge Function (provider key in secrets; provider-agnostic interface), actions:
lead summary, lead analysis with next best action, Meta campaign explanation. Data passed to the model is fetched
with the CALLER's permissions (user JWT, not service role) — never another org's data. Usage ledger (org, user,
feature, model, tokens, estimated cost, credits charged, status). Monthly allowance per plan; 80/90/100% alerts;
block at 100% with a clear quota-exceeded state; failures are not charged; idempotency key per request.
Tests: Deno tests with a mocked provider (charged once, failure not charged, over-quota rejected, other org's lead
id rejected); Playwright with mocked provider: summary appears on lead page, quota banner at 80%, blocked at 100%.
````

---

## STAGE 10 — 🔒 Razorpay billing

### M10.1 — 🔒 Subscriptions, trial and payment webhooks
Branch: `feature/billing-razorpay`
````text
MODULE M10.1 — Razorpay (TEST MODE only until launch).
Build: plan_prices mapped to Razorpay plan IDs (monthly/annual); checkout from Subscription Details (Razorpay
Checkout with subscription_id created server-side in an Edge Function); webhook Edge Function verifying
X-Razorpay-Signature (HMAC SHA256 of raw body with webhook secret), unique event id (idempotency), handling
subscription.activated / charged / pending / halted / cancelled / completed and payment.failed → subscriptions
status (trialing, active, past_due, grace, cancelled, expired), payments, invoices, subscription_events, audit.
Trial expiry and grace period via pg_cron; expired org becomes read-only then suspended (data kept).
Payment success is only trusted from a verified webhook or server-side signature verification — never from the
browser alone.
Tests: Deno tests with signed fixture payloads (bad signature rejected, duplicate event ignored, each event →
correct status); pgTAP status transitions; Playwright: trial banner and days left, checkout button opens Razorpay
test checkout (stub in CI), active plan shown after simulated webhook, expired org sees read-only state.
````

---

## STAGE 11 — 🔒 Production readiness

### M11.1 — Privacy, monitoring and launch checks
Branch: `feature/production-readiness`
````text
MODULE M11.1 — DPDP and operations.
Build: privacy notice + grievance contact page; consent records view; data subject requests (export a person's
data as JSON/CSV, correct, delete with audit) for org admins and Super Admin Data Requests screen; breach incident
log; retention job; Sentry error monitoring (no personal data in events); uptime check doc; .github workflow for
production migrations with manual approval; runbooks (outage, data incident, breach notification) in docs/runbooks/.
Production checklist doc: repo moved to Clixhora GitHub organization, hosting on a commercial plan, production
Supabase (Mumbai) with backups and PITR, restore drill done, secrets rotated, Meta/Razorpay live keys only in prod.
Tests: pgTAP export contains all of a person's records and nothing else; deletion removes personal fields and logs
it; Playwright: data request flow end-to-end; privacy page reachable from every login page.
Final: run the FULL test suite on staging (PLAYWRIGHT_BASE_URL=staging URL) and produce a launch QA report.
Senior engineer + external penetration test required before real client data.
````

---

## Prompt Q — Independent QA (use in a FRESH chat, not the one that wrote the code)

````text
You are the independent QA engineer for Clixhora CRM (context above). You did NOT write this code. Your job is to
find problems, not to approve. Module under test: [MODULE ID + NAME]. Branch/PR: [BRANCH].
Acceptance criteria / user stories: [PASTE THEM].

Do this:
1. Check out the branch, install, run: npm run build, npm run lint, npm run test, supabase test db,
   npx playwright test (all projects). Report counts.
2. Read the tests: are all acceptance criteria actually covered? Are any tests weak (asserting nothing, mocked
   too much, skipped, or testing the wrong thing)? List missing tests and WRITE them in e2e/qa/[module].spec.ts
   or supabase/tests/qa_[module].sql. Do not modify the developer's tests.
3. Run the blueprint QA checklist and add Playwright/pgTAP tests where possible:
   - Tenant isolation: Org A user cannot see/edit/export/search Org B data via UI, direct URL, API, jobs
   - Roles: Super Admin, Org Admin, Employee each see only what they should; denied actions blocked by backend
   - Module entitlement: module off → menu hidden AND data/API blocked; on → restored
   - Limits & quotas: reaching a limit shows quota state and blocks
   - UI states: loading, empty, error, permission-denied, quota-exceeded on desktop + phone (390px)
   - Validation: required fields, bad input, duplicates, very long text, special characters, Indian phone formats
   - Audit: privileged actions write correct audit entries (who, old/new, when)
   - Privacy: personal data included in export/delete
   - Security basics: no secrets in the browser bundle (grep dist/ for service_role, secret, sk_), no
     console errors, inputs sanitised, no "USING (true)" policies, RLS on every table
   - Accessibility: axe has no serious/critical violations; keyboard navigation works
   - Regression: the whole existing suite still passes
4. Explore manually with Playwright (headed or trace) for edge cases the criteria missed.

Output a QA REPORT:
- Module, version/commit, date, environment, devices/projects tested
- Test cases run / passed / failed (per suite)
- Bugs, each with: severity (Critical = data leak/loss, security hole, billing error; High = core flow broken;
  Medium = workaround exists; Low = cosmetic), steps to reproduce, expected vs actual, evidence (screenshot/trace path)
- Missing tests you added
- Decision: PASS / PASS WITH CONDITIONS (only Medium/Low open, with fix dates) / FAIL (any Critical or High)
Be strict: when unsure, it is a finding.
````
