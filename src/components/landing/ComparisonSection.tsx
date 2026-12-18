import { Check, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Reveal } from '@/components/landing/Reveal';

const TRADITIONAL_CRM = [
  'Limited AI-assisted decision support.',
  'Difficult employee activity monitoring across disconnected tools.',
  'Sales reports scattered across platforms.',
  'Repetitive manual processes.',
  'Complicated access management.',
  'Marketing and sales data separated.',
  'Manual lead allocation.',
  'Follow-ups managed in separate applications.',
  'Separate workspaces for different clients.',
  'Manual reporting and data consolidation.',
];

const YAJAMAAN_CRM: string[] = [
  'AI-Powered Assistant & Lead Insights (lead summaries & next-best-action).',
  'Employee Performance Tracking (activity, lead handling, follow-ups & sales metrics).',
  'Sales Performance Analytics.',
  'Workflow Automation (Planned).',
  'Role-Based Access & Permissions.',
  'Marketing Campaign Intelligence.',
  'Lead Assignment & Speed-to-Lead Tracking.',
  'Customer Follow-up Management.',
  'Multi-Client Agency Management (Planned).',
  'Custom Reports & Business Analytics.',
];

export function ComparisonSection() {
  return (
    <section
      id="comparison"
      className="border-b border-slate-200 bg-[#F5F1FA]/70 py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Yajamaan vs Traditional CRM
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
            Why Choose Yajamaan?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-200">
            Stop managing disconnected tools. Bring your leads, sales, marketing and team operations
            into one connected workspace.
          </p>
        </Reveal>

        <Reveal delayMs={100} className="mt-12 grid gap-6 md:grid-cols-2 lg:gap-8">
          {/* Left Column: Traditional CRM & Disconnected Tools */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
            <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
              <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Legacy Setup
              </span>
              <h3 className="mt-3 text-lg font-bold text-slate-800 dark:text-slate-100">
                Traditional CRM &amp; Disconnected Tools
              </h3>
            </div>

            <ul className="mt-6 space-y-4">
              {TRADITIONAL_CRM.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300"
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column: Yajamaan CRM */}
          <div className="rounded-2xl border border-[#6B3FD6]/40 bg-white p-6 shadow-md ring-1 ring-[#6B3FD6]/15 dark:border-[#6B3FD6]/60 dark:bg-slate-900 sm:p-8">
            <div className="flex items-center justify-between gap-4 border-b border-[#F5F1FA] pb-4 dark:border-slate-800">
              <div>
                <BrandLogo className="h-8 w-auto object-contain" />
                <h3 className="mt-2 text-lg font-bold text-[#5831B8] dark:text-white">
                  Yajamaan CRM
                </h3>
              </div>
              <span className="rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                Connected Workspace
              </span>
            </div>

            <ul className="mt-6 space-y-4">
              {YAJAMAAN_CRM.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm font-medium text-[#252238] dark:text-white"
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#6B3FD6] text-white">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
