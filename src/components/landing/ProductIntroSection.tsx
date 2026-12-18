import { useEffect, useState } from 'react';
import { Check, Layers, ShieldCheck, Users } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: 'Single source of truth',
    detail: 'Leads, contacts, companies, deals, and notes live in one structured workspace.',
  },
  {
    icon: Users,
    title: 'Aligned team execution',
    detail: 'Admins configure pipelines and rules while staff work from clear daily priorities.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-scoped visibility',
    detail: 'Dedicated Organization Admin and Employee portals keep access clean.',
  },
];

const RECORD_STEPS = [
  {
    stage: 'Lead',
    area: 'Lead Capture & Assignment',
    status: 'Rule-based routing & duplicate checks',
  },
  {
    stage: 'Contact',
    area: 'Company & Contact History',
    status: 'Notes, tasks, and scheduled appointments',
  },
  {
    stage: 'Deal',
    area: 'Deal & Pipeline Tracking',
    status: 'Stage progression from inquiry to close',
  },
  {
    stage: 'Follow-up',
    area: 'Marketing & Channel Context',
    status: 'Campaign source alongside sales activity',
  },
];

export function ProductIntroSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) {
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (prefersReduced) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % RECORD_STEPS.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <section
      id="overview"
      className="border-b border-slate-200 bg-[#FAF9FC] py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <Reveal className="lg:col-span-6">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Unified CRM Architecture
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Every lead. Every conversation. One organized workspace.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-200">
            The CRM for businesses and agencies that run lead ads: capture every lead, follow up
            on WhatsApp fast, and see which campaigns bring real customers.
          </p>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-200">
            Yajamaan unifies lead management, contacts, companies, deals and pipelines, tasks,
            notes and files, global search, lead ownership history, assignment rules, phone
            duplicate detection, speed-to-lead tracking, lead source tracking, and consent capture.
          </p>

          <dl className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item, idx) => (
              <Reveal key={item.title} delayMs={idx * 90}>
                <div className="group flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FA] text-[#6B3FD6] transition-colors duration-300 group-hover:bg-[#6B3FD6] group-hover:text-white dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                    <item.icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <dt className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </dt>
                    <dd className="text-sm text-slate-600 dark:text-slate-300">{item.detail}</dd>
                  </div>
                </div>
              </Reveal>
            ))}
          </dl>
        </Reveal>

        {/* Animated Unified Record Visual */}
        <Reveal delayMs={120} variant="scale-in" className="lg:col-span-6">
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  Unified Customer Record
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-bold">
                  {RECORD_STEPS.map((step, idx) => (
                    <span key={step.stage} className="inline-flex items-center gap-1.5">
                      <span
                        className={`transition-colors duration-300 ${
                          idx === activeIndex
                            ? 'text-[#6B3FD6] dark:text-purple-300'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {step.stage}
                      </span>
                      {idx < RECORD_STEPS.length - 1 ? (
                        <span className="text-slate-400" aria-hidden="true">
                          →
                        </span>
                      ) : null}
                    </span>
                  ))}
                </div>
              </div>
              <span className="animate-float-subtle inline-flex items-center gap-1.5 rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6B3FD6] animate-ping dark:bg-purple-300" />
                Organized Context
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {RECORD_STEPS.map((row, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={row.area}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`flex w-full items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'translate-x-1 border-[#6B3FD6]/50 bg-[#F5F1FA] shadow-xs dark:border-[#6B3FD6]/60 dark:bg-[#6B3FD6]/15'
                        : 'border-slate-100 bg-slate-50 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-transform duration-300 ${
                          isActive
                            ? 'scale-110 bg-[#6B3FD6] text-white'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {row.area}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{row.status}</p>
                      </div>
                    </div>
                    <span
                      className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold transition-opacity duration-300 sm:inline-flex ${
                        isActive
                          ? 'bg-[#6B3FD6] text-white opacity-100'
                          : 'opacity-0'
                      }`}
                    >
                      Active
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
