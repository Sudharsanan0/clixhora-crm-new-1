import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

const PORTAL_CARDS = [
  {
    title: 'Super Admin Portal',
    description: 'Platform-wide SaaS, module entitlements, AI limits, and integrations.',
    loginPath: '/super-admin/login',
    portalPath: '/super-admin',
  },
  {
    title: 'Organization Admin Portal',
    description: 'Leads, pipelines, Meta Ads attribution, employees, and workspace settings.',
    loginPath: '/organization/login',
    portalPath: '/organization',
  },
  {
    title: 'Employee Portal',
    description: 'Mobile-first daily follow-ups, assigned leads, calendar, and messages.',
    loginPath: '/employee/login',
    portalPath: '/employee',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-950 text-sm font-bold text-white">
              C
            </span>
            <div>
              <p className="text-sm font-bold text-slate-950">Clixhora CRM</p>
              <p className="text-xs text-slate-500">One CRM. Every Business.</p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            Stage 1 Static UI Shell
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
        <section className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">
            Portal Directory
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 sm:text-base">
            Stage 1 previews the three login screens and three portal layouts with static menus.
            Authentication and database permissions are connected in Stages 2–4.
          </p>
        </section>

        <section
          aria-label="Clixhora CRM portals"
          className="grid gap-6 md:grid-cols-3"
        >
          {PORTAL_CARDS.map((portal) => (
            <Card key={portal.title} className="flex flex-col justify-between bg-white">
              <CardHeader>
                <CardTitle className="text-lg">{portal.title}</CardTitle>
                <CardDescription>{portal.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2.5">
                <Link
                  to={portal.loginPath}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-950 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
                >
                  <span>Open login page</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to={portal.portalPath}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100"
                >
                  Preview portal layout
                </Link>
              </CardContent>
            </Card>
          ))}
        </section>
      </main>
    </div>
  );
}
