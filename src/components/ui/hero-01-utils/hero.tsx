import { ArrowRight, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { NavIcon } from '@/components/NavIcon';
import { LOCAL_ROUTES } from '@/config/domains';
import { ORGANIZATION_NAVIGATION } from '@/config/navigation';

const PIPELINE_COLUMNS = [
  {
    stage: 'New Leads',
    accent: 'bg-[#6B3FD6]',
    cards: [
      { name: 'Meta Lead Ads — Inbound', meta: 'Auto-assigned · Consent logged' },
      { name: 'Website Demo Enquiry', meta: 'Follow-up scheduled' },
    ],
  },
  {
    stage: 'Follow-up',
    accent: 'bg-emerald-600',
    cards: [
      { name: 'WhatsApp Click-to-Chat', meta: 'Template sent · Call logged' },
      { name: 'B2B Agency Discovery', meta: 'Speed-to-lead tracked' },
    ],
  },
  {
    stage: 'Qualified Deals',
    accent: 'bg-amber-600',
    cards: [
      { name: 'Annual CRM Rollout', meta: 'Proposal in review' },
      { name: 'Multi-seat Sales Team', meta: 'Next-best-action ready' },
    ],
  },
];

export interface HeroSectionProps {
  onOpenDemo: () => void;
}

export function HeroSection({ onOpenDemo }: HeroSectionProps) {
  const sidebarGroups = ORGANIZATION_NAVIGATION.groups.slice(0, 3);

  return (
    <section className="relative overflow-hidden bg-white pt-12 pb-12 dark:bg-slate-950 sm:pt-16 sm:pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero 01 Editorial Split Header */}
        <div className="grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <p
              style={{ animationDelay: '40ms' }}
              className="animate-hero-in inline-flex items-center gap-2 rounded-full border border-[#6B3FD6]/25 bg-[#F5F1FA] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#6B3FD6] dark:border-[#6B3FD6]/40 dark:bg-[#6B3FD6]/15 dark:text-purple-200"
            >
              ONE CONNECTED WORKSPACE FOR GROWING BUSINESSES AND AGENCIES
            </p>

            <h1
              style={{ animationDelay: '110ms' }}
              className="animate-hero-in mt-5 text-4xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]"
            >
              Your Business. Your Team.{' '}
              <span
                style={{ animationDelay: '180ms' }}
                className="animate-hero-in inline-block text-[#6B3FD6] dark:text-purple-300"
              >
                Everything Connected.
              </span>
            </h1>
          </div>

          <div className="lg:col-span-5">
            <p
              style={{ animationDelay: '230ms' }}
              className="animate-hero-in text-base leading-relaxed text-[#777486] dark:text-slate-200 sm:text-lg"
            >
              Meet Yajamaan, the CRM workspace that brings your leads, clients, sales operations,
              marketing and team collaboration together in one organized platform.
            </p>

            <div
              style={{ animationDelay: '300ms' }}
              className="animate-hero-in mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
            >
              <Link
                to={LOCAL_ROUTES.startFreeTrial}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#6B3FD6] px-6 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#5831B8]"
              >
                <span>Start free trial</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-[#252238] transition-colors hover:bg-[#F5F1FA] hover:text-[#6B3FD6] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
              >
                <span>Request a Demo</span>
              </button>
              <a
                href="#featured-showcase"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-sm font-semibold text-[#252238] transition-colors hover:bg-[#F5F1FA] hover:text-[#6B3FD6] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
              >
                Explore the Platform
              </a>
            </div>
          </div>
        </div>

        {/* Dominant Product Showcase inside Browser Frame */}
        <div
          style={{ animationDelay: '370ms' }}
          className="animate-hero-in relative mx-auto mt-12 sm:mt-14"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-x-3 -top-3 -bottom-3 rounded-3xl bg-[#F5F1FA] dark:bg-[#6B3FD6]/10"
          />

          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            {/* Browser chrome */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/90">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
              </div>
              <div className="rounded-md border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                Yajamaan CRM · Organization Admin Workspace
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Product Preview
              </span>
            </div>

            {/* Authentic Organization Admin interface structure */}
            <div className="grid md:grid-cols-[240px_1fr]">
              <aside className="hidden border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 md:block">
                <div className="mb-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <BrandLogo className="h-7 w-auto object-contain" />
                  <span className="mt-1.5 inline-flex rounded bg-[#F5F1FA] px-2 py-0.5 text-[10px] font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                    Organization Admin
                  </span>
                </div>
                <div className="space-y-4">
                  {sidebarGroups.map((group, groupIdx) => (
                    <div key={group.heading} className="space-y-1">
                      <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        {group.heading}
                      </p>
                      <ul className="space-y-0.5">
                        {group.items.slice(0, groupIdx === 0 ? 5 : 3).map((item, idx) => {
                          const isActive = groupIdx === 0 && idx === 0;
                          return (
                            <li
                              key={item.path}
                              className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs ${
                                isActive
                                  ? 'bg-[#6B3FD6] font-semibold text-white'
                                  : 'font-medium text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <NavIcon name={item.icon} className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </aside>

              {/* Main workspace preview */}
              <div className="bg-[#FAF9FC] p-4 dark:bg-slate-950 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                      Organization Admin · Workspace
                    </p>
                    <p className="text-lg font-bold text-slate-950 dark:text-white">
                      Sales Pipeline &amp; Lead Operations
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="animate-float-subtle inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                      <Clock className="h-3.5 w-3.5 text-[#6B3FD6] dark:text-purple-300" aria-hidden="true" />
                      Speed-to-Lead SLA
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#6B3FD6] px-2.5 py-1 text-xs font-medium text-white">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      Unified View
                    </span>
                  </div>
                </div>

                {/* Pipeline columns */}
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {PIPELINE_COLUMNS.map((col) => (
                    <div
                      key={col.stage}
                      className="rounded-xl border border-slate-200 bg-white p-3 transition-shadow hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between pb-2.5">
                        <span className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                          <span className={`h-2 w-2 rounded-full ${col.accent}`} aria-hidden="true" />
                          {col.stage}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-300">
                          Stage view
                        </span>
                      </div>
                      <div className="space-y-2">
                        {col.cards.map((card) => (
                          <div
                            key={card.name}
                            className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 transition-colors hover:border-[#6B3FD6]/30 dark:border-slate-800 dark:bg-slate-950"
                          >
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">
                              {card.name}
                            </p>
                            <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-300">
                              <CheckCircle2 className="h-3 w-3 text-[#6B3FD6] dark:text-purple-300" aria-hidden="true" />
                              {card.meta}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
