import {
  Kanban,
  Megaphone,
  MessageCircle,
  Phone,
  Sparkles,
  Timer,
  UserPlus,
} from 'lucide-react';

const ECOSYSTEM_ITEMS = [
  { label: 'Meta Lead Ads', icon: Megaphone, tag: 'Sync & Reporting' },
  { label: 'Lead Management', icon: UserPlus, tag: 'Core CRM' },
  { label: 'Sales Pipeline', icon: Kanban, tag: 'Deals & Stages' },
  { label: 'WhatsApp Follow-ups', icon: MessageCircle, tag: 'Click-to-Chat' },
  { label: 'AI Insights', icon: Sparkles, tag: 'Lead Summaries' },
  { label: 'One-Tap Call Logging', icon: Phone, tag: 'Call History' },
  { label: 'Speed-to-Lead SLA', icon: Timer, tag: 'Response Tracking' },
];

export function BrandSlider() {
  const repeatedItems = [...ECOSYSTEM_ITEMS, ...ECOSYSTEM_ITEMS];

  return (
    <section
      aria-label="Yajamaan CRM connected ecosystem"
      className="border-y border-slate-200 bg-[#FAF9FC] py-8 dark:border-slate-800 dark:bg-slate-900/60"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
          Everything connected to your customer journey.
        </p>
      </div>

      <div className="marquee-container relative mt-5 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#FAF9FC] to-transparent dark:from-slate-950 sm:w-24"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#FAF9FC] to-transparent dark:from-slate-950 sm:w-24"
        />

        <div className="animate-brand-marquee flex w-max gap-4 px-4">
          {repeatedItems.map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              aria-hidden={idx >= ECOSYSTEM_ITEMS.length}
              className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                <item.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {item.label}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                  {item.tag}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

