# Stage 3B-2 Manual QA Checklist (Online Dev Project)

Use this checklist to verify signup, email confirmation callback, invite acceptance, and employee management against the online `clixhora-dev` Supabase project.

## Prerequisites
- Frontend running with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` pointing to `clixhora-dev`.
- Redirect URLs configured in Supabase Auth settings:
  - `<origin>/auth/callback`
  - `<origin>/employee/accept-invite`
  - `<origin>/organization/accept-invite`
  - `<origin>/reset-password`
- `invite-employee` Edge Function deployed on `clixhora-dev`.

## 1. Self-serve signup (`/signup`)
1. Open `/` and click **Start free trial**. Confirm it navigates to `/signup`.
2. Open `/login` and confirm the **Start free trial** link points to `/signup`.
3. Submit the form without checking **I agree to the Terms and Privacy Policy**.
   - **Expected:** Inline validation error shown; no signup request sent.
4. Click the **Terms** and **Privacy Policy** links to confirm `/terms` and `/privacy` render cleanly.
5. Fill valid details (full name, new work email, organization name, password >= 8 chars, confirm match), check consent, submit.
   - **Expected:** Shows `"Check your email to confirm your account"`.
6. Repeat signup with an **already-registered** email.
   - **Expected:** Shows the exact same `"Check your email to confirm your account"` message (no enumeration).

## 2. Confirmation callback (`/auth/callback`)
1. Click the confirmation link from the inbox email.
   - **Expected:** Creates the organization once with a 14-day trial, clears `pending_org_name`, refreshes portal access, and lands on `/organization`.
2. Refresh `/auth/callback` or open it in a second tab with the same session.
   - **Expected:** No second organization is created; redirects back to `/organization`.
3. Visit `/auth/callback#error=access_denied&error_code=otp_expired`.
   - **Expected:** Friendly expired/invalid link page with a link to `/login`.

## 3. Employees page & Invite (`/organization/employees`)
1. Signed in as an **Owner** or **Admin**, open `/organization/employees` (also test sidebar **Employees** link).
   - **Expected:** Lists current workspace members (Name, Email, Role, Status) and shows **Invite employee** button.
   - *Note:* Email column currently shows `—` because `public.profiles` does not expose email yet.
2. Open the **Invite employee** dialog.
   - **Expected:** Role dropdown lists organization roles and **never** includes `Owner`.
3. Invite a brand-new email with role `Sales Executive`.
   - **Expected:** Button disables while sending; server responds `"Invitation sent"`.
4. Re-invite an already active member.
   - **Expected:** Shows `"This person already belongs to this workspace"`.
5. Signed in as an **Employee**, try opening `/organization/employees` directly.
   - **Expected:** Redirected to `/employee`.

## 4. Accept invite (`/employee/accept-invite` and `/organization/accept-invite`)
1. Open the invite email link for a **brand-new** invited user.
   - **Expected:** Shows **Set your password** (min 8 + confirm), updates password, calls `activate_my_invitation()`, and redirects to the right portal.
2. Invite an **existing** user and open their magic link email.
   - **Expected:** Skips the password step, activates the invitation, and redirects to the right portal.
3. Visit `/employee/accept-invite#error=access_denied&error_code=otp_expired`.
   - **Expected:** Shows `"This invitation link has expired. Ask your administrator to send it again."`

## 5. Stage 3B-1 QA fixes
- **B-1:** Path boundary check (`/organizationX` and `/employeeX` rejected).
- **B-2:** Visit `/reset-password#error=access_denied&error_code=otp_expired` — expired link banner appears immediately on load with a link to `/forgot-password`.
- **B-3:** Check browser Network tab on app startup while signed in — `my_portal_access` RPC is called only once.

