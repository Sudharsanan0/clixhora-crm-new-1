# YAJAMAAN CRM (by Clixhora) — Project Context for AI Assistants

> Paste this whole file at the start of a conversation with any AI assistant (or keep it in the repo as `docs/PROJECT_CONTEXT.md`).
> It describes the product, the decisions already made, the current state, and the rules the AI must follow.
> Last updated: 16 Dec 2026.

---

## 0. Instructions to the AI reading this

1. You are helping **two junior developers (interns), Sudha and Ajith**, who are learning while building. Explain *why*, not just *what*. Prefer small, reviewable steps over large code dumps.
2. **Do not change decisions listed in section 4** without saying so explicitly and explaining the trade-off.
3. **Never** put secrets (Supabase `service_role` key, Razorpay key secret, Meta/Google tokens, AI provider keys, database passwords) in frontend code, in git, or in chat. Secrets live in `.env` files (git-ignored), Supabase Edge Function secrets, or the hosting dashboard.
4. **Security is more important than speed.** Every tenant-owned table must have Row Level Security (RLS). Hiding a menu item is not security; the database must block access.
5. Do not write login, RLS policies, permissions, webhooks or billing code for them to paste blindly. Explain it, let them write it, and remind them it must be reviewed.
6. No fake functionality: no hardcoded dashboard numbers, no fake API responses presented as real, no buttons that pretend to work. If something is not built yet, show a clearly labelled "coming soon / not connected yet" state.
7. Respect the current stage (section 9). Don't jump ahead to later stages unless asked.

---

## 1. Product summary

Product: Yajamaan CRM, by Clixhora

**Yajamaan CRM (developed by Clixhora) — "One CRM. Every Business."**
A commercial, multi-tenant, subscription CRM SaaS built for India first, using `#5F41DE` as the primary brand color with full Light and Dark theme support.

**Launch market:** businesses and agencies that generate leads from **Meta (Facebook/Instagram) lead ads**: real estate, education, clinics, local services, and the marketing agencies that run their ads.

**Core loop version 1 must win:**
Meta lead ad → lead appears in the CRM in seconds → automatic assignment to a salesperson → WhatsApp / call follow-up from a phone → pipeline to a deal → report showing which campaigns produce qualified leads and revenue (cost per qualified lead, lead-to-deal rate).

**Long-term:** more industries via configurable modules (never separate codebases), Google Ads, AI assistant, automation, agency multi-client workspaces, white-label, public API.

**Reference documents (owned by Clixhora):**
- Master prompt ("Clixhora Universal CRM SaaS — Master Product Requirements")
- Universal CRM SaaS Project Blueprint v1.1 (22 pages)
- Architecture & implementation plan (Claude Doc)
- Build playbook A–Z for a two-person team (Claude Doc) — the working plan

Where the master prompt and blueprint disagree: **master prompt wins on stack and pricing**; blueprint rules on security, QA and team still apply.

---

## 2. Team

| | Sudha | Ajith |
|---|---|---|
| Role (Stages 0–1) | Developer A — leads frontend | Developer B — leads database/backend |
| Laptop | MacBook Air 2017, Intel i5, 8 GB RAM, macOS Monterey 12.7.6 (cannot upgrade) | Asus, Windows, 16 GB RAM |
| Editor | Antigravity IDE (Intel build) | VS Code / Antigravity IDE |
| Node.js | 22 LTS | 22 LTS (via nvm-windows) |
| Project folder | `~/dev/clixhora-crm` | `C:\dev\clixhora-crm` |
| Docker | Not possible (macOS too old) — uses online Supabase dev project | Docker Desktop + WSL 2 working |
| GitHub | Sudharsanan0 | kumarboobesh765-code |

- Roles swap every stage; both must learn every layer.
- They share one chat with their senior reviewer (Claude) and start messages with their name.
- Every pull request is reviewed and approved by the other developer before merging.
- **Blueprint section 16.1:** a senior engineer experienced in multi-tenant SaaS must review the system before any real client data is stored. This is required before launch.

---

## 3. Product structure: public marketing site + three portals (plus a later client portal)

One React app currently serves the public marketing landing page at `/` and three portal areas (`/organization`, `/employee`, `/super-admin`) with independent sidebar/content scrolling (`PortalLayout`). Portal access will be decided by the server/database in Stage 3, never by the URL alone.

**Current Development Login (temporary):**
- Single unified login page at `/login` (`UnifiedLoginPage.tsx`) with three selectable workspace options: `Organization Admin`, `Employee Portal`, and `Super Admin` (marked `Internal`), plus development-only `Preview Workspace` links.
- `/organization/login`, `/employee/login`, and `/super-admin/login` currently redirect to `/login`.
- Public website header and footer link directly to `/login` via a single `Login` action (no login dropdown, and `Super Admin` is hidden from public navigation).
- Separate per-portal login experiences and production subdomains (`www.yajamaan.com`, `crm.yajamaan.com`) will be introduced when production authentication and domain routing are configured.

| Portal | Dev Login | Portal Path (now) | Future subdomain | Users |
|---|---|---|---|---|
| Super Admin | `/login` (Internal option; `/super-admin/login` redirects) | `/super-admin` | `crm.yajamaan.com` / internal | Clixhora platform staff only. No self-registration. MFA required. |
| Organization Admin | `/login` (`/organization/login` redirects) | `/organization` | `crm.yajamaan.com` | Business owners/managers; agencies (later) |
| Employee | `/login` (`/employee/login` redirects) | `/employee` | `crm.yajamaan.com` | Salespeople and staff; mobile-first PWA; invite-only |
| Client portal (later, agency plan) | — | — | — | Read-only view for an agency's end client |

### 3.1 Super Admin sidebar
- **Platform Overview:** Dashboard, Platform Analytics, Revenue & MRR, Organization Growth, Platform Usage
- **SaaS Management:** Organizations / Clients, Agencies & Linked Clients, All Users, Subscription Plans, Add-ons & Pricing, Payments & Invoices, Trials & Renewals
- **Module Control Center:** Module Library, Create / Configure Module, Plan Default Modules, Module Permissions, Organization Module Access, Feature Entitlements, Module Versions & Releases, Feature Flags
- **AI Management:** AI Providers & Models, Plan AI Allowances, Organization Allowance Overrides, AI Usage & Cost Analytics, AI Limits & Policies, AI Logs
- **Integrations:** Third-Party Integration Marketplace, Meta Platform Integration, Google Ads Integration, WhatsApp Integration, Email & SMS Providers, API Approval Status, API Management, Webhooks, Integration Logs
- **System Administration:** Roles & Permissions, Audit Logs, System Health, Background Jobs, Backups & Data Management, Data Requests, Support & Tickets
- **Account:** Platform Settings, My Profile, Logout

### 3.2 Organization Admin sidebar
- **Workspace:** Dashboard, Leads, Contacts, Clients, Companies, Deals & Pipelines, Appointments, Tasks & Activities, Notes, Duplicate Leads, Lead Assignment Rules, Speed-to-Lead SLA
- **Marketing:** Meta Ads, Google Ads, Performance, Campaign Attribution, Marketing Reports, Unified Marketing Overview
- **Communication:** Messages, WhatsApp, Call Logs, Email, Notifications
- **AI & Automation:** AI Assistant, AI Insights, Workflow Automation, Automation History
- **Business Management:** Products & Services, Quotations, Documents, Invoices & Payments (future)
- **Analytics:** Sales Analytics, Lead Analytics, Employee Performance, Customer Analytics, Custom Reports
- **Organization Management:** Employees, Teams & Departments, Roles & Permissions, Integrations, Custom Fields, Saved Views, Workspace Settings, Data Privacy
- **Agency Management (Agency plan only — hidden until Stage 5+):** Client Organizations, Create Client Workspace, Switch Workspace, Combined Reports, Client Portal Access
- **Account & Billing:** Subscription Details, Add-ons, AI Usage, Payment History, Help & Support, My Profile, Logout

### 3.3 Employee sidebar (laptop) / bottom bar (phone)
- **My Workspace:** Dashboard, My Leads, My Clients, My Appointments, Follow-ups Due Today, My Tasks, Calendar
- **Communication:** Messages, WhatsApp, Call History, Email
- **Marketing (if permitted):** Meta Ads Reports, Google Ads Reports, Performance Reports
- **Productivity:** Notes, AI Assistant, Notifications, My Documents
- **Personal:** My Profile, Personal Settings, Help & Support, Logout
- **Phone bottom bar:** Today, Leads, Calendar, Messages, More

Navigation is eventually generated from the database (plan defaults + Super Admin overrides + user permissions). In Stage 1 menus are fixed/static.

---

## 4. Decisions already made (do not change without discussion)

| Area | Decision |
|---|---|
| Frontend | React 19 + TypeScript (strict) + Vite 8; Tailwind CSS v4 (`@tailwindcss/vite`); shadcn-style UI primitives; React Router v7; Lucide React; Light/Dark `ThemeProvider`; one app with public landing page (`/`) + three portal areas |
| Backend (v1) | **Supabase**: Postgres, Auth, Row Level Security, Storage, Realtime, **Edge Functions (TypeScript)**, `pg_cron`. **No Java Spring Boot, no NestJS, no Next.js, no Prisma, no Better Auth in v1** (these appear in older documents/prototype). |
| Main security wall | RLS policies + SQL helper functions (`is_member()`, `has_permission()`, `has_module()`), proven by automated database tests (pgTAP) on every pull request |
| Database | Shared schema, `organization_id` on every tenant-owned table; `organizations.parent_organization_id` from day one (for agencies later); phone numbers stored raw + normalized E.164; money as integer paise; timestamps `timestamptz` UTC; migrations via Supabase CLI in git |
| Region | Supabase in **Mumbai (ap-south-1)** for DPDP / India data residency |
| Hosting (now) | Vercel (Sudha's Hobby account). **Hobby is non-commercial only** — must move to Vercel Pro or Cloudflare Pages before the first paying customer. Hobby also blocks preview builds for Ajith's commits (not a team member) → Sudha merges PRs into `main`. |
| Payments | Razorpay (India), monthly and annual subscriptions |
| Node | Node.js 22 for both developers (Sudha's Mac cannot run Node 24+) |
| AI coding agents | Helpers only. Stages 0–1 typed by hand. Never let an agent write auth, RLS, permissions, webhooks or billing unreviewed. |

---

## 5. Pricing and plans (configurable by Super Admin — never hardcode limits)

| Plan | Price | Summary |
|---|---|---|
| Starter | ₹1,999/month | Core CRM, leads, contacts, clients, appointments, tasks, notes, 1 pipeline, basic dashboards, Meta Lead Ads sync + basic report, WhatsApp click-to-chat, basic employee management |
| Professional (Most Popular) | ₹4,999/month | + advanced leads/pipelines, assignment automation, SLA, employee analytics, multiple teams, advanced Meta Ads Analyzer, AI lead analysis, custom fields |
| Enterprise | ₹9,999/month | + advanced permissions, departments, advanced analytics/automation, Google Ads Analyzer (Planned), advanced AI & API access (Planned), advanced audit logs, priority support |
| Custom Plan | Let's Talk | Custom business requirements, flexible workspace/module configuration, custom team & permission structure, multi-workspace/agency discussions, tailored onboarding, custom commercial proposal |

- **Billing toggle (public website):** Monthly and Yearly (`SAVE 15%` — calculated as `Monthly × 12 × 0.85`).
- **Free trial:** No free trial is offered on the public website (`14-DAY FREE TRIAL` badges and trial FAQ copy have been removed).
- **Agency plan:** Removed from the public pricing page; Agency Management remains hidden in Organization Admin until Stage 5+.

Proposed (unapproved) limits — Starter / Professional / Enterprise: users 5 / 15 / 50; contacts+leads 10k / 50k / 2 lakh; storage 5 / 25 / 100 GB; AI credits 0 / 1,000 / 5,000 per month. GST inclusive/exclusive not yet decided.

**Add-ons (mandatory defaults):** +5 users ₹499/mo · +10,000 contacts ₹499/mo · WhatsApp integration ₹499/mo + usage · Advanced automation ₹999/mo · Custom API integration (custom price) · White-label ₹4,999/mo.

Entitlement resolution order: plan defaults → active add-ons → Super Admin organization overrides (these survive plan changes) → module dependencies → global feature flags.

---

## 6. Version 1 scope (first paid release)

**In v1:**
- Three login pages, role checks, tenant isolation — all with automated tests
- Super Admin: create/suspend organizations, edit plans and limits, module on/off per organization, audit log, MFA
- Organization Admin: invite employees, roles Admin / Employee with own-records or all-records access, workspace settings, lead stages
- CRM: leads with timeline, contacts, clients, one pipeline with deals, tasks, notes, appointments with reminders, duplicate detection by phone (E.164) with manual merge, lead assignment rules (round robin / by source / by campaign), speed-to-lead tracking and alerts, CSV import/export, dashboard
- Employee mobile portal (PWA): today's follow-ups, my leads, one-tap call, WhatsApp click-to-chat (`wa.me`) with templates, log outcome
- Meta Lead Ads: connect page, webhook sync with no duplicates, consent record per lead, auto-assign, campaign report (spend, leads, CPL, cost per qualified lead, lead-to-deal rate)
- Simple AI: lead summary, lead analysis, Meta campaign explanation; monthly allowance per plan; usage ledger
- Razorpay: 14-day trial, subscriptions, webhooks (signature-verified, idempotent), grace period, invoices
- DPDP basics: privacy notice, consent records, data export/deletion requests, Data Processing Agreement template

**Later (v2+):** agency workspaces and client portal, Google Ads Analyzer, full AI assistant (Q&A, drafts, credit wallet), self-serve add-ons, workflow automation, WhatsApp Business API inbox, custom roles and departments, white-label, public API.

---

## 7. Security and compliance rules

- RLS enabled on every tenant table; a CI test fails if a new table lacks it.
- Automated tests prove Org A cannot read/write Org B data, and an employee cannot enter the admin portal — via UI, direct URL and API.
- Never trust an organization ID sent by the browser without checking membership.
- Webhooks (Razorpay, Meta): verify signature, store raw event with provider event ID as a unique key, ignore duplicates.
- Staging never holds real client data. Production has backups, and a restore has been tested.
- India's **DPDP Rules 2025**: core obligations (notice, consent, security safeguards, breach reporting, retention, data-subject rights) apply from **13 May 2027**. Clixhora is data processor for customers' lead data. Legal review before paid launch.
- External security review / penetration test before real client data.

---

## 8. Environments, repo and workflow

| Item | Value |
|---|---|
| GitHub repo | `https://github.com/Sudharsanan0/clixhora-crm-new-1` (**private**; owner Sudha, Ajith collaborator) |
| Branches | `main` (production), `prototype` (old Next.js prototype — reference only, never build on it) |
| Live site | https://clixhora-crm-new-1.vercel.app (Vercel, redeploys on every merge to `main`) |
| Local dev | `npm install` → `npm run dev` → http://localhost:5173 |
| Supabase | `clixhora-dev` (online, Mumbai) for development — being set up in Stage 2; later `clixhora-staging` and `clixhora-prod` |

**Current repo contents:** Vite 8 + React 19 + TypeScript app; Tailwind CSS v4; Oxlint; Vitest + Testing Library (`npm run test`); Playwright E2E tests in `tests/e2e/` (run in GitHub Actions CI on PRs; Sudha's macOS 12 runs `npm run lint`, `npm run test`, and `npm run build` locally); `.nvmrc` = 22; `.gitignore` blocks `.env` / `.env.*` (allows `.env.example`); centralized route/URL config in `src/config/domains.ts`.

**Git workflow:**
1. `git checkout main && git pull`
2. `git checkout -b feature/...` (or `fix/...`, `docs/...`, `chore/...`) — one branch per task
3. Small commits with clear messages (`feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`)
4. Push → pull request → the *other* developer reviews (runs it, comments, approves) → senior review → Sudha merges
5. Delete the branch after merging
- Never commit directly to `main`. Never force-push `main`.
- Commit email = GitHub noreply address (Sudha `132282254+Sudharsanan0@users.noreply.github.com`, Ajith `231615796+kumarboobesh765-code@users.noreply.github.com`).

**Every stage:** starts with user stories + testable acceptance criteria; ends with QA by the other developer (tenant isolation, roles, module on/off, limits, loading/empty/error/permission-denied/quota states, mobile, validation, audit, privacy) and a sign-off note. Critical/high bugs block the stage.

---

## 9. Roadmap and current status

| # | Stage | Weeks | Status |
|---|---|---|---|
| 0 | Setup and fundamentals (tools, Git, Vite app, Vercel) | 2–3 | ✅ Done (11 Dec 2026) |
| 1 | React and UI: three login pages + three portal layouts (static menus), responsive, Tailwind + shadcn/ui + React Router | 2–3 | ⏳ In progress |
| 2 | Database and SQL: identity tables (organizations with parent field, users, memberships, roles), migrations, seed data | 2–3 | |
| 3 | Login, RLS, tenant isolation (most important): Supabase Auth, signup creates org + owner + trial, invites, per-portal access, pgTAP isolation tests in CI | 3–4 | |
| 4 | Plans, modules, Super Admin: limits, module overrides, `has_module()` in RLS, sidebar from database, audit log, MFA | 2–3 | |
| 5 | CRM part 1: leads, contacts, clients, tasks, notes, timeline | 4–5 | |
| 6 | CRM part 2: appointments, pipeline/deals, duplicates, CSV, assignment rules, speed-to-lead, dashboard | 4–5 | |
| 7 | Employee mobile portal (PWA) | 2–3 | |
| 8 | Meta Lead Ads + campaign report | 3–4 | |
| 9 | Simple AI | 2–3 | |
| 10 | Razorpay billing | 3 | |
| 11 | Production readiness: company-owned repo/hosting, production Supabase, domain, Sentry, privacy docs, senior + external security review, 3–5 design partners | 2–3 | |

Total ≈ 34–45 weeks (8–11 months) to version 1.

**Stage 1 — current status & tasks:**
- Implemented: Public marketing landing page (`/`), Light/Dark theme toggle, official transparent Yajamaan CRM logos, unified development login page (`/login`) with redirects from `/organization/login`, `/employee/login`, and `/super-admin/login`, three responsive portal layouts (`SuperAdminLayout`, `OrganizationLayout`, `EmployeeLayout`) with independent sidebar/content scrolling and mobile bottom bar/drawer, and unit + E2E test suites.
- Next: Supabase `clixhora-dev` (Mumbai) setup, SQL migrations, and Stage 2/3 authentication & RLS isolation.

**Approvals to start early (need Clixhora's business documents):** Meta Business Verification + App Review (leads_retrieval, pages_manage_ads, pages_read_engagement, ads_read); Google Ads manager account + developer token + OAuth brand verification; Razorpay KYC.

---

## 10. Open questions (not yet decided)

- Agency pricing (proposal: ₹9,999 base incl. 5 workspaces + ₹1,299 per extra)
- Final plan limits and trial profile; annual pricing; GST inclusive/exclusive
- Long-term hosting (Vercel Pro vs Cloudflare Pages) and moving repo to a Clixhora-owned GitHub organization
- Who the senior engineer reviewer will be, and when
- AI provider for v1
- Data retention period after a module is revoked or a subscription expires (proposal: 90 days read-only, then erasure with notice)
