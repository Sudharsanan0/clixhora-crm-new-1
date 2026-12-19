import { Lightbulb, Sparkles } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const AI_ITEMS = [
  {
    icon: Sparkles,
    title: 'Lead summaries',
    detail: 'Condense notes, calls, and lead source history into a quick brief before follow-up.',
  },
  {
    icon: Lightbulb,
    title: 'Lead analysis & next-best-action',
    detail: 'Surface suggested next steps to help reps prioritize active leads.',
  },
  {
    icon: Sparkles,
    title: 'Meta campaign insight explanations',
    detail: 'Plain-language explanations of campaign CPL and qualification trends.',
  },
];

export function AiAutomationSection() {
  return (
    <section
      id="ai-automation"
      className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
        {/* AI Assistant */}
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <span className="inline-flex items-center rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
              AI Assistant · Core Insights
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
              Understand your leads. Make better decisions.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-200">
              Yajamaan&apos;s AI Assistant works beside your lead records and Meta campaign reports
              — summarizing context and suggesting next steps while keeping your team in control.
            </p>
            <ul className="mt-6 space-y-3">
              {AI_ITEMS.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                    <item.icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* AI Insights Panel beside a Lead Record */}
          <Reveal delayMs={120} className="lg:col-span-7">
            <div className="grid gap-4 rounded-2xl border border-slate-200 bg-[#FAF9FC] p-5 dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  Lead Record
                </p>
                <p className="mt-1 text-sm font-bold text-slate-950 dark:text-white">
                  Inbound Lead — Clinic Inquiry
                </p>
                <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <p>Source: Meta Lead Ads</p>
                  <p>Consent: Captured</p>
                  <p>Last activity: WhatsApp template sent</p>
                </div>
              </div>

              <div className="rounded-xl border border-[#6B3FD6]/30 bg-white p-4 shadow-xs dark:border-[#6B3FD6]/50 dark:bg-slate-950">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B3FD6] dark:text-purple-300">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Insights Panel
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    Illustrative
                  </span>
                </div>
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="rounded-lg bg-[#F5F1FA] p-2.5 text-slate-800 dark:bg-[#6B3FD6]/15 dark:text-slate-100">
                    <span className="font-semibold">Lead Summary:</span> Inquiry from Meta Lead Ads;
                    awaiting appointment slot confirmation.
                  </div>
                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                    <span className="font-semibold">Next-Best-Action:</span> Log a quick follow-up
                    call and confirm preferred time.
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
