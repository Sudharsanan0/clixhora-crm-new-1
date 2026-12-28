# Stage 3B-3 Manual QA Checklist — First Super Admin (with Senior Reviewer)

> **Important:** Perform these steps together with the senior engineer on the **designated environment only**. Never commit credentials, TOTP secrets, or recovery codes to git or chat.

## Prerequisites

1. Confirm `supabase/config.jsonc` (or the hosted project Auth → MFA settings) has TOTP **enroll** and **verify** enabled.
2. Confirm migrations through `20261228123000_platform_role_lockdown.sql` are applied.
3. Have a phone with an authenticator app ready (e.g., Google Authenticator, Authy, 1Password, or Bitwarden).

## Step 1 — Create the first Super Admin user (Senior + Team)

1. In Supabase Dashboard → **Authentication → Users**, invite or create the first platform owner account using an internal Clixhora email address.
2. Copy the created user's `id` (UUID).
3. In the SQL Editor (as project owner/admin), insert a single row into `public.platform_users`:
   ```sql
   insert into public.platform_users (user_id, platform_role)
   values ('<USER_UUID>', 'owner');
   ```
4. Verify no other unexpected rows exist:
   ```sql
   select user_id, platform_role, created_at from public.platform_users;
   ```

## Step 2 — Verify hidden login & non-admin blocking

1. Open `/` and `/login` and confirm there is **no visible link** to `/super-admin` or `/super-admin/login`.
2. Navigate directly to `/super-admin` while logged out:
   - Expected: redirected to `/super-admin/login`.
3. Inspect `<head>` on `/super-admin/login`:
   - Expected: `<meta name="robots" content="noindex">` is present.
4. Try signing in at `/super-admin/login` with a normal Organization Owner or Employee account:
   - Expected: signed out immediately, generic message `"Email or password is incorrect."`, never reaches `/super-admin`.

## Step 3 — First-time TOTP MFA enrolment

1. Sign in at `/super-admin/login` with the new platform owner email + password.
2. Expected: enrolment screen (`Enrol TOTP MFA`) shows:
   - QR code rendered as an `<img>` element;
   - manual-entry secret as text.
3. Scan the QR code with the authenticator app (or enter the secret manually).
4. Enter an **incorrect** 6-digit code first (e.g. `000000`):
   - Expected: `"Invalid code. Try again."` (remains on enrolment screen).
5. Enter the **current valid** 6-digit code from the authenticator app and click **Verify and continue**.
6. Expected: redirected to `/super-admin` Dashboard showing the **Organizations** table (Name, Status, Trial ends, Created, Members) with no personal data (no emails or phone numbers).

## Step 4 — Returning sign-in, 5-attempt lockout, and logout

1. Click **Logout** in the Super Admin sidebar.
   - Expected: redirected to `/super-admin/login`.
2. Try visiting `/super-admin` directly:
   - Expected: redirected back to `/super-admin/login`.
3. Sign in again with the platform owner email + password.
   - Expected: skips enrolment and shows **Enter verification code** directly.
4. (Optional check) Enter 5 wrong 6-digit codes in a row:
   - Expected: after the 5th attempt, signed out and returned to the email/password step with `"Too many invalid attempts. Please sign in again."`.
5. Sign in with valid email, password, and current 6-digit code:
   - Expected: lands on `/super-admin` Dashboard with the Organizations table loaded.

## Step 5 — Audit log verification

1. Confirm each call to `platform_list_organizations()` writes a row to `public.audit_logs` with `action = 'platform.list_organizations'` and `actor_user_id = <USER_UUID>`.

## Step 6 — Sign-off

- [ ] Senior reviewer present and verified `platform_users` rows
- [ ] TOTP factor enrolled and verified on personal authenticator app
- [ ] Non-platform account denied with generic error
- [ ] 5-attempt MFA limit verified
- [ ] Logout & 30-minute idle timeout reviewed
- [ ] `audit_logs` entry confirmed

Signed off by: _______________________ &nbsp;&nbsp; Date: _______________

