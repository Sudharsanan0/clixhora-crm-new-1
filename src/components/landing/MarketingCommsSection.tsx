import {
  CheckCircle2,
  Code2,
  CreditCard,
  Globe,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Plug,
} from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const CORE_INTEGRATIONS = [
  {
    name: 'Meta Lead Ads',
    icon: Megaphone,
    description: 'Sync Facebook & Instagram lead ads with consent capture and campaign reporting.',
    badge: 'Core Integration',
  },
  {
    name: 'WhatsApp Click-to-Chat',
    icon: MessageCircle,
    description: 'Start WhatsApp conversations from a phone with pre-filled message templates.',
    badge: 'Core Integration',
  },
  {
    name: 'Razorpay Subscription Billing',
    icon: CreditCard,
    description: 'Recurring subscription billing for Indian organizations.',
    badge: 'Core Integration',
  },
];

const PLANNED_INTEGRATIONS = [
  {
    name: 'Google Ads Analyzer',
    icon: Globe,
    description: 'Google Ads campaign reporting, keyword analysis, and synchronization health.',
    badge: 'Planned Feature',
  },
  {
    name: 'WhatsApp Business API Shared Inbox',
    icon: MessageSquare,
    description: 'Official WhatsApp Business API messaging and shared team inbox.',
    badge: 'Planned Feature',
  },
  {
    name: 'Advanced Integrations & Public API',
    icon: Code2,
    description: 'Additional third-party providers, webhooks, and public API access.',
    badge: 'Planned Feature',
  },
];

const CORE_PLATFORM_SCOPE = [
  'Core CRM',
  'Lead and contact management',
  'Sales pipeline',
  'Employee mobile portal',
  'Meta Lead Ads',
  'AI lead summaries & insights',
  'Razorpay subscriptions',
  'Organization security and permissions',
];

const PLANNED_EXPANSION_SCOPE = [
  'Agency multi-client workspaces',
  'Google Ads Analyzer',
  'Advanced AI assistant',
  'Workflow automation',
  'WhatsApp Business API shared inbox',
  'Custom roles and departments',
  'White-label',
  'Public API',
];

export function MarketingCommsSection() {
  return (
    <section
      id="marketing-comms"
      className="border-b border-slate-200 bg-[#FAF9FC] py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
        <div>
          <Reveal className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
              <Plug className="h-3.5 w-3.5" aria-hidden="true" />
              Integrations
            </span>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
              Connected where it matters most.
            </h2>
            <p className="mt-3 text-base text-[#777486] dark:text-slate-200">
              Launch with Meta Lead Ads, WhatsApp click-to-chat, and Razorpay billing — with Google
              Ads Analyzer and WhatsApp Business API on the product roadmap.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {/* Core Integrations */}
            <Reveal className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Core Platform Integrations
              </p>
              {CORE_INTEGRATIONS.map((item) => (
                <div
                  key={item.name}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#6B3FD6] text-white">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#252238] dark:text-white">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#777486] dark:text-slate-300">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {item.badge}
                  </span>
                </div>
              ))}
            </Reveal>

            {/* Planned Integrations */}
            <Reveal delayMs={100} className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
                Planned Integrations
              </p>
              {PLANNED_INTEGRATIONS.map((item) => (
                <div
                  key={item.name}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                      <item.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-[#252238] dark:text-white">
                        {item.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#777486] dark:text-slate-300">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F5F1FA] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                    {item.badge}
                  </span>
                </div>
              ))}
            </Reveal>
          </div>
        </div>

        {/* Core Platform vs Planned Expansion */}
        <Reveal
          delayMs={100}
          className="grid gap-6 border-t border-slate-200 pt-14 dark:border-slate-800 md:grid-cols-2"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Core Platform Scope
            </span>
            <h3 className="mt-3 text-lg font-bold text-[#252238] dark:text-white">
              Launch capabilities
            </h3>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {CORE_PLATFORM_SCOPE.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <span className="inline-flex rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
              Planned Features
            </span>
            <h3 className="mt-3 text-lg font-bold text-[#252238] dark:text-white">
              Upcoming expansion modules
            </h3>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {PLANNED_EXPANSION_SCOPE.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B3FD6] dark:bg-purple-300"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
