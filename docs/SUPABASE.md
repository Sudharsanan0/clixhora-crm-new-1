# Supabase Local & Online Setup Guide (Clixhora CRM)

This project supports both **local Docker development** (Ajith on Windows) and **linked online development** against `clixhora-dev` in Mumbai (Sudha on macOS 12, where Docker cannot run).

---

## 1. What Is Inside `supabase/`?

- `supabase/config.jsonc` — Project configuration for the Supabase CLI (API ports, Postgres version, seed paths, auth settings). *(Supabase CLI v3 generates `config.jsonc` instead of the older `config.toml`.)*
- `supabase/migrations/` — Timestamped SQL files (`<timestamp>_name.sql`) that define tables, constraints, triggers, grants, and RLS policies. Applied in chronological order.
- `supabase/seed.sql` — Safe fake/test data loaded after migrations during `npx supabase db reset` (local only).
- `supabase/tests/` — Automated pgTAP SQL tests run via `npx supabase test db` to verify RLS, privileges, and constraints.
- `supabase/functions/` — Supabase Edge Functions (Deno/TypeScript) added in later stages.
- `supabase/.temp/` — Local CLI state created by `supabase link` (git-ignored).

---

## 2. Local Setup on Windows (Ajith — Docker Desktop + WSL 2)

1. Make sure **Docker Desktop** (with WSL 2 backend) is running.
2. Start the local Supabase stack:
   ```powershell
   npx supabase start
   ```
   *(The first start downloads the Supabase Docker images and may take a few minutes. On slower Docker Desktop setups where optional containers like `logflare` or `studio` hit the 2s healthcheck timeout, use: `npx supabase start -x logflare,vector,realtime,imgproxy,edge-runtime,storage-api --ignore-health-check`.)*
3. Copy `.env.example` to `.env.local` and fill in the **two public values** from the `npx supabase start` (or `npx supabase status`) output:
   - `VITE_SUPABASE_URL` = the local **API / Project URL** (typically `http://127.0.0.1:54321`)
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = the local **Publishable** key (labelled `Publishable` or `anon` in CLI output)
4. Open **Supabase Studio** in your browser at the **Studio URL** printed by `npx supabase start` (typically `http://127.0.0.1:54323`).
5. Useful daily commands:
   ```powershell
   npx supabase status   # Show local URLs and keys again
   npx supabase stop     # Stop local containers (keeps your local DB data)
   ```

---

## 3. Online `clixhora-dev` Setup on Mac (Sudha — No Docker)

Sudha connects directly to the online `clixhora-dev` project (Mumbai, `ap-south-1`):

1. Authenticate the CLI once (opens browser login):
   ```bash
   npx supabase login
   ```
2. Link this repo to the online `clixhora-dev` project:
   ```bash
   npx supabase link --project-ref <clixhora-dev-project-ref>
   ```
   When prompted, type the `clixhora-dev` database password directly into the terminal. Never save the password in git or chat.
3. Copy `.env.example` to `.env.local` and fill in the values from the Supabase Dashboard (**Project Settings -> API Keys**):
   - `VITE_SUPABASE_URL` = Project URL (`https://<project-ref>.supabase.co`)
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = **Publishable** key (older dashboards label this `anon` / `public`)

---

## 4. Which Keys Are Safe vs Secret?

| Key / Value | Safe in `.env.local` / Frontend? | Notes |
|---|---|---|
| **Project / API URL** (`VITE_SUPABASE_URL`) | Yes | Public endpoint URL for the Supabase API. |
| **Publishable key** (`anon` key, `VITE_SUPABASE_PUBLISHABLE_KEY`) | Yes | Designed for browser use; access is strictly restricted by Postgres `GRANT`s and Row Level Security (RLS). |
| **Secret key** (`service_role` key) | **NEVER** | Bypasses all RLS! Keep only in server/Edge Function secrets or CI secrets. |
| **Database URL / Postgres password / JWT secret** | **NEVER** | Grants full database/token control. Never put in `.env.local`, frontend code, git, or chat. |

---

## 5. Safety Rules

- **Never commit `.env.local`** — `.gitignore` ignores `.env`, `.env.*`, and `supabase/.temp/` (plus `supabase/.gitignore` ignores `.temp`), while allowing `.env.example` (variable names only, no values).
- **Never run `npx supabase db reset --linked` or `npx supabase db push`** without coordinating with your teammate first, as those commands modify the shared online `clixhora-dev` database.
- **Fixing stale `supabase/.temp/rest-version` locally:** When `supabase link` runs, `supabase/.temp/rest-version` can store a PostgREST tag (`v17.1`) that isn't published on container registries, causing `npx supabase start` to fail without `-x`. If that happens, delete the stale cached version file (keeping `project-ref` and `linked-project.json` intact) or clear `supabase/.temp` and run `npx supabase start`:
  ```powershell
  Remove-Item supabase\.temp\rest-version -ErrorAction SilentlyContinue
  npx supabase start
  ```

---

## 6. Deploying Stage 3A Backend to Online `clixhora-dev` (Manual Checklist)

After PRs for Stage 3A Part 1 & Part 2 are reviewed and merged, push and configure `clixhora-dev` in this exact order:

### a) Preview & push database migrations
```powershell
npx supabase db push --remote --dry-run
npx supabase db push --remote
```
*(Inspect the `--dry-run` list first before running the live push.)*

### b) Deploy the `invite-employee` Edge Function
```powershell
npx supabase functions deploy invite-employee
```

### c) Configure Edge Function secrets (variable names only)
Supabase **automatically injects** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` into deployed Edge Functions—do **not** set those manually. Set these two app-specific variables for production CORS and invite links:
- `SITE_URL` — production frontend URL (`https://clixhora-crm-new-1.vercel.app`)
- `ALLOWED_ORIGINS` — comma-separated CORS allowlist (for example `https://clixhora-crm-new-1.vercel.app,http://localhost:5173,http://127.0.0.1:5173`)

Command shape (fill values locally when running):
```powershell
npx supabase secrets set SITE_URL=<your-prod-url> ALLOWED_ORIGINS=<comma-separated-origins>
```

### d) Dashboard → Authentication settings on `clixhora-dev`
1. **Authentication → URL Configuration**:
   - **Site URL**: `https://clixhora-crm-new-1.vercel.app` *(or `http://localhost:5173` while testing locally)*
   - **Redirect URLs**:
     - `http://localhost:5173/**`
     - `http://127.0.0.1:5173/**`
     - `https://clixhora-crm-new-1.vercel.app/**`
2. **Authentication → Sign In / Providers → Email**:
   - Enable **Confirm email** (`ON`).
3. **Authentication → Multi-Factor Authentication (MFA)**:
   - Enable **App Authenticator (TOTP)** (`ON` for both enroll and verify).
4. **Authentication → Emails (Templates)**:
   - Review the **Invite user** template (for new employees/admins invited via `inviteUserByEmail`) and the **Magic Link** template (used when an already-registered user is added to a workspace and receives a sign-in link), ensuring links use `{{ .ConfirmationURL }}` / `{{ .RedirectTo }}`.

---

## 7. Creating and Removing the First Platform Admin (Super Admin) Manually

Until Stage 4 role checks are complete, only ONE platform user may exist, with platform_role = 'owner'.

Nobody can promote themselves (or anyone else) to a platform admin through the app: `platform_users` has **no** `INSERT`, `UPDATE`, or `DELETE` grants or RLS policies for `anon` or `authenticated`. Every addition or removal is done **by hand with the senior engineer**, running manual SQL as `postgres` in the **Supabase Dashboard → SQL Editor**.

### Prerequisites (must happen first)

1. The user **signs up** (or accepts an invite) so their row exists in `auth.users`.
2. The user **enrols MFA (TOTP)** in the app before being granted access. `public.is_platform_admin()` returns `false` unless **both** a `platform_users` row exists **and** the session JWT has `aal = 'aal2'`.

### Granting Super Admin access

```sql
-- Run ONLY by hand with the senior engineer in the Supabase Dashboard SQL Editor
-- (never in app code or migrations).
-- Replace the email with the real Clixhora staff email after signup + TOTP MFA enrolment.
insert into public.platform_users (user_id, platform_role)
select id, 'owner'
from auth.users
where email = 'founder@clixhora.com';
```

> **Warning:** Double-check the email address before running this SQL. A `platform_users` row with `owner` grants cross-tenant Super Admin access once the user verifies MFA (`aal2`).

### Removing a Super Admin

Run this by hand with the senior engineer in the **Supabase Dashboard → SQL Editor**:

```sql
-- Run ONLY in the Supabase Dashboard SQL Editor.
delete from public.platform_users
where user_id = (
  select id
  from auth.users
  where email = 'founder@clixhora.com'
);
```

Because `is_platform_admin()` checks `public.platform_users` on every request, access is revoked immediately on the user's next API/database call. If the person is leaving Clixhora completely, also disable or remove their account in **Authentication → Users**.

---

## 8. Known behaviours

- If the invite email fails after a re-invite role change, the new role is saved; retrying resends the email (QA 3B backend Finding #2).

### Lost MFA phone (Super Admin) — EMERGENCY ONLY

> ⚠️ Emergency only, done together with the senior. Never test this on the real Super Admin.
> Never run the DELETE without the senior's explicit "go" for that exact command.

1. Confirm the person's identity in person or by phone call. Never by email alone.
2. Find the user id (read-only):
   ```sql
   select id, email from auth.users where email = 'PUT-EMAIL-HERE';
   ```
3. Check their MFA factors (read-only):
   ```sql
   select id, factor_type, status, created_at
   from auth.mfa_factors
   where user_id = 'PUT-USER-ID-HERE';
   ```
4. Only with the senior's "go": remove the factors.
   ```sql
   delete from auth.mfa_factors where user_id = 'PUT-USER-ID-HERE';
   ```
5. The person logs in at /super-admin/login and sets up MFA again on the new phone.
6. Record in the project log: who, when, why, and who approved it.