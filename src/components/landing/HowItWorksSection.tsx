import { ArrowRight } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const WORKFLOW_SEQUENCE = [
  { step: '01', label: 'META LEAD AD', detail: 'Facebook & Instagram lead ad' },
  { step: '02', label: 'LEAD CAPTURE', detail: 'Synced & deduplicated in CRM' },
  { step: '03', label: 'AUTOMATIC ASSIGNMENT', detail: 'Routed via rules & SLA' },
  { step: '04', label: 'WHATSAPP / CALL FOLLOW-UP', detail: 'Click-to-chat & call log' },
  { step: '05', label: 'SALES PIPELINE', detail: 'Tracked through deal stages' },
  { step: '06', label: 'DEAL CONVERSION', detail: 'Qualified lead to customer' },
  { step: '07', label: 'CAMPAIGN PERFORMANCE REPORT', detail: 'Cost per qualified lead & ROI' },
];

export function HowItWorksSection() {
  return (
    <section className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Core Workflow Visualization
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
            From First Enquiry to Closed Deal.
          </h2>
          <p className="mt-4 text-base text-[#777486] dark:text-slate-200">
            How Yajamaan connects every step of your lead-to-revenue journey.
          </p>
        </Reveal>

        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
          {WORKFLOW_SEQUENCE.map((item, index) => (
            <li key={item.step} className="relative">
              <Reveal
                delayMs={index * 75}
                className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-[#FAF9FC] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#6B3FD6]/50 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#6B3FD6] text-[11px] font-bold text-white">
                      {item.step}
                    </span>
                    {index < WORKFLOW_SEQUENCE.length - 1 ? (
                      <ArrowRight
                        className="hidden h-4 w-4 text-[#6B3FD6]/70 dark:text-purple-300/70 lg:block"
                        aria-hidden="true"
                      />
                    ) : null}
                  </div>
                  <h3 className="mt-3 text-xs font-bold uppercase tracking-wide text-[#252238] dark:text-white">
                    {item.label}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#777486] dark:text-slate-300">
                  {item.detail}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
