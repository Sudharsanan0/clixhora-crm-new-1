# Stage 3B-1 Manual QA Checklist (Online Dev Project)

Use your own test accounts on the online **development** Supabase project. Never run these steps against production.

## Prerequisites
- Local `.env.local` has only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (no `service_role` or `sb_secret` key).
- Dev server is running (`npm run dev`).
- Test accounts prepared in the dev Supabase project:
  1. **Admin user**: active membership with `portal_type = 'admin'` (`owner` or `admin`).
  2. **Employee user**: active membership with `portal_type = 'employee'` (`manager`, `sales_executive`, or `viewer`).
  3. **Multi-workspace user**: active memberships in 2+ organizations.
  4. **No-workspace user**: valid auth account with zero active memberships.

## Checklist
1. **Unauthenticated guards**
   - Visit `/organization` while signed out → redirected to `/login`.
   - Visit `/employee` while signed out → redirected to `/login`.
   - Sign in as the **Admin user** after being redirected from `/organization/leads` → returns to `/organization/leads`.
2. **Legacy login redirects**
   - Visit `/organization/login` → redirects to `/login`.
   - Visit `/employee/login` → redirects to `/login`.
3. **Single login form & generic error**
   - Confirm `/login` shows only Work email + Password (no workspace tiles, no Super Admin text or link).
   - Submit an unregistered email + random password → shows `"Email or password is incorrect."`.
   - Submit a registered email + wrong password → shows the exact same `"Email or password is incorrect."` message.
   - Verify the submit button is disabled while the request is in flight.
4. **Post-login routing via `my_portal_access()`**
   - **Admin user** → lands on `/organization`.
   - **Employee user** → lands on `/employee`.
   - **Multi-workspace user** → lands on `/choose-workspace`, lists all organizations with role/portal labels, and clicking one opens the matching portal.
   - **No-workspace user** → lands on `/no-workspace-access`, and clicking **Logout** signs out and returns to `/login`.
5. **Wrong-portal guard redirects**
   - Signed in as **Admin user**, visit `/employee` → redirected to `/organization`.
   - Signed in as **Employee user**, visit `/organization` → redirected to `/employee`.
6. **Super Admin blocked**
   - Visit `/super-admin` (signed in or signed out) → shows the `"Coming in 3B-3"` page. No access granted yet.
7. **Logout everywhere**
   - **Organization Admin** desktop sidebar **Logout** → calls `signOut`, redirects to `/login`.
   - **Organization Admin** mobile drawer **Logout** → calls `signOut`, redirects to `/login`.
   - **Employee Portal** desktop sidebar **Logout** → calls `signOut`, redirects to `/login`.
   - **Employee Portal** mobile bottom bar **More → Logout** → calls `signOut`, redirects to `/login`.
   - After logout, pressing browser Back or revisiting `/organization` redirects back to `/login`.
8. **Forgot password & Reset password**
   - Visit `/forgot-password`, submit an existing email → shows `"If an account exists, we've sent a reset link."`.
   - Submit a non-existent email → shows the exact same message.
   - Open the email link pointing to `<origin>/reset-password`.
   - Try a password under 8 characters → blocked with validation error.
   - Try mismatched confirm password → blocked with validation error.
   - Submit a valid matching password (8+ chars) → updates password via `updateUser`, redirects to `/login`.
   - Sign in with the new password and confirm portal routing works.

