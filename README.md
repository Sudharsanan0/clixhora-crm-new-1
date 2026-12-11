# Clixhora CRM

Multi-tenant CRM SaaS for businesses and agencies that run Meta lead ads.
One CRM. Every Business.

## Tech stack
- React + TypeScript + Vite
- Supabase (database, login, file storage) — from Stage 2
- Deployed on Vercel

## Getting started
Requires Node.js 22 (see `.nvmrc`).

```bash
npm install
npm run dev
```
Then open http://localhost:5173

## How we work
- Never commit directly to `main`
- One branch per task: `feature/...`, `fix/...`, `docs/...`
- Every pull request is reviewed and approved by the other developer before merging
- Never commit secrets — `.env` files are ignored by git

## Team
- Ajith: database and backend (Developer B)
- Sudha: frontend (Developer A)