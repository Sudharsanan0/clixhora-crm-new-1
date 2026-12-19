import { ArrowRight, Check } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const INCLUDED_FOUNDATIONS = [
  'Organization Admin & Employee portals',
  'Configurable module access per workspace',
  'Multi-tenant isolation & role-based permissions',
  'Guided onboarding with the Yajamaan CRM team',
];

export interface PricingSectionProps {
  onOpenDemo: () => void;
}

export function PricingSection({ onOpenDemo }: PricingSectionProps) {
  return (
    <section
      id="pricing"
      className="border-b border-slate-200 bg-[#FAF9FC] py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Pricing &amp; Plans
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Tailored plans for your organization.
          </h2>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-200">
            Subscription plans, add-ons, and trial provisioning are finalized with your workspace
            requirements. Request a walkthrough to review the right setup for your team.
          </p>
        </Reveal>

        <Reveal
          delayMs={120}
          className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-10"
        >
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-7">
              <span className="inline-flex rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                Custom &amp; Trial Onboarding
              </span>
              <h3 className="mt-4 text-2xl font-bold text-slate-950 dark:text-white">
                Built to match your team size and modules
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-200">
                Yajamaan supports configurable modules, team seats, and optional add-ons managed
                through your organization subscription.
              </p>

              <ul className="mt-6 space-y-2.5">
                {INCLUDED_FOUNDATIONS.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
                  >
                    <Check
                      className="h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#FAF9FC] p-6 dark:border-slate-800 dark:bg-slate-950 md:col-span-5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Ready to see Yajamaan in action?
              </p>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Schedule a live product walkthrough with the Yajamaan CRM team to review your setup.
              </p>
              <button
                type="button"
                onClick={onOpenDemo}
                className="mt-2 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6B3FD6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5831B8] cursor-pointer"
              >
                <span>Request a Demo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
