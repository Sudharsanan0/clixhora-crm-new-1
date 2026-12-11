# CRM-SOFTWARE — Universal CRM SaaS Platform (Blueprint v1.1 UI)

Interactive, mobile-first, multi-tenant CRM SaaS UI built with **Next.js 15, React 19, TypeScript, Tailwind CSS, and Lucide Icons** following **Universal CRM SaaS Platform Project Blueprint v1.1**.

## Installed UI Stack
- **Next.js** (`next`) + **React** (`react`, `react-dom`) + **TypeScript**
- **Tailwind CSS** (`tailwindcss`, `postcss`, `autoprefixer`)
- **shadcn/ui foundation** (`clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`)

## Getting Started
```bash
npm install
npm run dev
```
Then open `http://localhost:3000`.

## Key Blueprint Capabilities Demonstrated
- **5 Role Views & Dynamic Sidebars**: Super Admin, Agency Admin, Client Admin, Employee (Sales Rep PWA), and Client Viewer (Read-Only Portal).
- **Core MVP Loop**: Meta Lead Ads → E.164 Phone De-duplication & DPDP Consent → Speed-to-Lead SLA → WhatsApp Click-to-Chat / One-Tap Call Log → Kanban Pipeline → Cost per Qualified Lead & CRM Revenue.
- **Live Module Governance**: Super Admin Plan Defaults + Organization Module Overrides (with mandatory audit reasons) dynamically update tenant sidebars and route access.
- **QA State & Mobile PWA Preview**: Toggle Loading, Empty, Permission Denied, Quota Exceeded, and 390px Mobile PWA layout directly in the header.
## Team
- Ajith: database and backend (Developer B)
- Sudha: frontend (Developer A)