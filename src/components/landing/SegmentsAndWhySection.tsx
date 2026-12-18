import {
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  Megaphone,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const SEGMENTS = [
  {
    icon: Megaphone,
    title: 'Lead-Ad Businesses',
    description:
      'Capture Meta Lead Ads, track speed-to-lead, and connect campaign spend to qualified outcomes.',
  },
  {
    icon: Briefcase,
    title: 'Digital Marketing Agencies',
    description:
      'Analyze campaign CPL and lead quality alongside structured sales follow-ups.',
  },
  {
    icon: Building2,
    title: 'Real Estate Businesses',
    description:
      'Route property inquiries, schedule site visits, and follow up quickly via WhatsApp and calls.',
  },
  {
    icon: GraduationCap,
    title: 'Education Businesses',
    description:
      'Manage student inquiries, counseling calls, and admission follow-ups in one pipeline.',
  },
  {
    icon: Stethoscope,
    title: 'Clinics',
    description:
      'Organize patient inquiries, appointment scheduling, and timely follow-up reminders.',
  },
  {
    icon: Wrench,
    title: 'Local Service Businesses',
    description:
      'Respond faster to local inquiries and keep quotes, notes, and customer history organized.',
  },
];

const DIFFERENTIATORS = [
  {
    title: 'Connected business workspace',
    detail: 'Leads, pipelines, marketing, and communication share one data model.',
  },
  {
    title: 'Role-based portals',
    detail: 'Dedicated experiences for Organization Admins and Employees.',
  },
  {
    title: 'Centralized customer information',
    detail: 'Contacts, companies, notes, tasks, and documents stay linked.',
  },
  {
    title: 'Configurable modules',
    detail: 'Plan defaults, module permissions, and feature entitlements adapt to each tenant.',
  },
  {
    title: 'Integrated business workflows',
    detail: 'Lead routing, follow-ups, appointments, and quotations work together.',
  },
  {
    title: 'Organized team operations',
    detail: 'Clear ownership for admins and a mobile-first daily view for field and sales staff.',
  },
  {
    title: 'Scalable multi-tenant architecture',
    detail: 'Built on PostgreSQL with strict tenant isolation and row-level security.',
  },
];

export function SegmentsAndWhySection() {
  return (
    <>
      {/* SECTION 9: Built for growing businesses */}
      <section
        id="segments"
        className="border-b border-slate-200 bg-[#FAF9FC] py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
              Built for Growing Businesses
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              Designed for teams that run on relationships.
            </h2>
          </Reveal>

          <Reveal delayMs={100} className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SEGMENTS.map((segment) => (
              <div
                key={segment.title}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#6B3FD6]/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                  <segment.icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-950 dark:text-white">
                  {segment.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-200">
                  {segment.description}
                </p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      {/* SECTION 10: Why Yajamaan */}
      <section className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <Reveal className="lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
              Why Yajamaan
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              More than a place to store customer details.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-200">
              Yajamaan is engineered as an operational backbone — combining multi-tenant governance,
              configurable modules, and role-specific workspaces in one cohesive system.
            </p>
          </Reveal>

          <Reveal delayMs={120} className="lg:col-span-7">
            <dl className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {DIFFERENTIATORS.map((item) => (
                <div
                  key={item.title}
                  className="grid gap-1 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-4"
                >
                  <dt className="flex items-center gap-2.5 text-sm font-bold text-slate-950 dark:text-white sm:col-span-5">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                      aria-hidden="true"
                    />
                    {item.title}
                  </dt>
                  <dd className="pl-6.5 text-sm text-slate-600 dark:text-slate-200 sm:col-span-7 sm:pl-0">
                    {item.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>
    </>
  );
}

