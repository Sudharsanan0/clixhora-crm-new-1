# Branded Auth Email Templates (Yajamaan CRM)

This guide covers the four branded authentication emails stored in `supabase/templates/` and how to apply them to the online `clixhora-dev` Supabase project.

---

## 1. Templates Included

All four templates use simple, mobile-friendly table HTML with inline CSS, text-only `Yajamaan CRM` branding (no external images or fonts), no scripts or tracking pixels, a single primary button linking to `{{ .ConfirmationURL }}`, a plain-text fallback URL, and the footer:

> If you didn't request this, you can ignore this email.

| Config Key (`supabase/config.jsonc`) | Dashboard Template Name | Subject | File | Used When |
|---|---|---|---|---|
| `confirmation` | **Confirm signup** | `Confirm your Yajamaan CRM account` | `supabase/templates/confirmation.html` | A new user signs up at `/signup` and must confirm their email. |
| `invite` | **Invite user** | `You've been invited to Yajamaan CRM` | `supabase/templates/invite.html` | An org admin invites a **brand-new** email address via `invite-employee`. |
| `magic_link` | **Magic Link** | `Your Yajamaan CRM sign-in link` | `supabase/templates/magic_link.html` | An org admin invites an **already-registered** email address to another workspace, or a user requests a magic link. |
| `recovery` | **Reset password** | `Reset your Yajamaan CRM password` | `supabase/templates/recovery.html` | A user requests a password reset at `/forgot-password`. |

---

## 2. Applying Templates to Online `clixhora-dev` (Manual Step With Senior)

> **Important:** Do **not** push email templates with automated scripts or `--remote`/`--linked` commands. Updating the online `clixhora-dev` dashboard is a **manual step done together with the senior engineer**.

1. Sign in to the Supabase Dashboard and open the **`clixhora-dev`** project.
2. In the left sidebar, go to **Authentication → Email Templates** (labelled **Emails → Templates** on newer dashboards).
3. Repeat for each of the four templates in the table above:
   - Click the template tab (**Confirm signup**, **Invite user**, **Magic Link**, **Reset password**).
   - Paste the exact **Subject** from the table above into the **Subject heading** field.
   - Open the matching `.html` file from `supabase/templates/`, copy the **entire** file contents, and paste it into the **Message (Body)** HTML editor.
   - Double-check that `{{ .ConfirmationURL }}` appears unchanged in both the button `href` and the fallback link.
   - Click **Save**.
4. Send one quick test email of each type (or trigger them against `clixhora-dev` with a test inbox) to confirm subject lines, rendering on phone/desktop, and working redirect links.

---

## 3. Sender Address & Custom SMTP (Launch Checklist)

- **Until the custom domain and SMTP provider are set up**, the email **From** address stays **Supabase's default sender** (for example, `noreply@mail.app.supabase.io`).
- Setting up a custom domain (SPF, DKIM, DMARC) and production SMTP (e.g., Resend, Postmark, SES, or SendGrid) is tracked on the **launch checklist** before real customers onboard.
- Supabase's default sender has strict hourly rate limits and lower deliverability, so it is intended for development/staging only.

---

## 4. Local Verification (Mailpit)

Locally, `supabase/config.jsonc` registers all four templates under `auth.email.template`. After editing any template or `config.jsonc`:

1. Restart the local Supabase stack so GoTrue reloads the templates:
   ```powershell
   npx supabase stop
   npx supabase start -x realtime,studio,imgproxy,logflare,vector,postgres-meta --ignore-health-check
   ```
2. Trigger each flow against `http://127.0.0.1:54321` (sign up, invite, magic link, password reset).
3. Open **Mailpit** at `http://127.0.0.1:54324` and inspect each captured email:
   - Confirm the subject matches the table above.
   - Confirm the HTML renders cleanly with no external requests and shows the button + fallback link.
   - Verify the `{{ .ConfirmationURL }}` link resolves against the local Auth verify endpoint (`http://127.0.0.1:54321/auth/v1/verify?...`) and redirects properly to the configured app URL.
