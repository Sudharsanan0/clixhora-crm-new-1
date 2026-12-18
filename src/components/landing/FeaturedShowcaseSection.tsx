import { useState } from 'react';
import {
  BarChart3,
  Check,
  Database,
  Megaphone,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

type ShowcaseTabId =
  | 'crm-leads'
  | 'marketing-intel'
  | 'communication'
  | 'ai-automation'
  | 'analytics';

interface ShowcaseTab {
  id: ShowcaseTabId;
  label: string;
  icon: typeof Database;
  availability: 'Core Platform' | 'Included & Planned' | 'Planned Feature';
  title: string;
  description: string;
  features: string[];
  previewLabel: string;
  previewRows: { left: string; right: string }[];
}

const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    id: 'crm-leads',
    label: 'CRM & Leads',
    icon: Database,
    availability: 'Core Platform',
    title: 'Capture, deduplicate, assign, and track every lead',
    description:
      'Keep leads, contacts, companies, deals, tasks, notes, and files organized with global search, ownership history, phone duplicate detection, and consent capture.',
    features: [
      'Lead management, contacts, companies & deal pipelines',
      'Lead ownership history & automatic assignment rules',
      'Phone number duplicate detection & speed-to-lead tracking',
      'Lead source tracking, consent capture & global search',
    ],
    previewLabel: 'Illustrative Core CRM Lead Record',
    previewRows: [
      { left: 'Lead Source & Consent', right: 'Meta Lead Ads · Consent captured' },
      { left: 'Duplicate Check', right: 'Phone verified · No duplicate found' },
      { left: 'Assignment & SLA', right: 'Auto-assigned · Speed-to-lead active' },
      { left: 'Ownership History', right: 'Full audit trail preserved' },
    ],
  },
  {
    id: 'marketing-intel',
    label: 'Marketing Intelligence',
    icon: Megaphone,
    availability: 'Core Platform',
    title: 'Meta Ads Analyzer built directly into your CRM',
    description:
      'Connect your Meta Ads account for Facebook and Instagram reporting across campaigns, ad sets, and ads — linking ad spend directly to qualified leads and deals.',
    features: [
      'Campaign, ad set & ad-level reporting (Spend, Reach, Impressions)',
      'Clicks, CTR, CPC, CPM, Leads & Cost per Lead (CPL)',
      'Cost per qualified lead & lead-to-deal conversion rate',
      'Campaign comparisons, budget pacing & insight summaries',
    ],
    previewLabel: 'Illustrative Meta Ads Analyzer View',
    previewRows: [
      { left: 'Campaign & Ad Set Metrics', right: 'Spend · Reach · Impressions · CTR · CPC' },
      { left: 'Lead Efficiency', right: 'Leads · CPL · Cost per Qualified Lead' },
      { left: 'Pipeline Conversion', right: 'Lead-to-deal rate by campaign' },
      { left: 'Budget Pacing', right: 'Daily & monthly pacing visibility' },
    ],
  },
  {
    id: 'communication',
    label: 'Communication',
    icon: MessageCircle,
    availability: 'Included & Planned',
    title: 'Fast WhatsApp follow-ups and one-tap call logging',
    description:
      'Respond quickly using WhatsApp click-to-chat, message templates, conversation logging, and one-tap call history. WhatsApp Business API & shared inbox are planned features.',
    features: [
      'WhatsApp click-to-chat with reusable message templates',
      'Conversation logging & follow-up reminders',
      'One-tap call logging & structured call history',
      'WhatsApp Business API & shared inbox (Planned)',
    ],
    previewLabel: 'Illustrative Follow-up Timeline',
    previewRows: [
      { left: 'WhatsApp Click-to-Chat', right: 'Template pre-filled · Core Platform' },
      { left: 'One-Tap Call Log', right: 'Outcome & next follow-up logged' },
      { left: 'Conversation History', right: 'Attached to lead & contact record' },
      { left: 'WhatsApp Business API', right: 'Planned' },
    ],
  },
  {
    id: 'ai-automation',
    label: 'AI & Automation',
    icon: Sparkles,
    availability: 'Included & Planned',
    title: 'Practical AI guidance and rule-based workflows',
    description:
      'AI lead summaries, next-best-action suggestions, and Meta campaign explanations are part of the core experience; the visual workflow builder is on the product roadmap.',
    features: [
      'AI lead summaries, lead analysis & next-best-action',
      'Meta campaign insight explanations (human-in-the-loop)',
      'Workflow triggers, conditions, branching & delays (Planned Feature)',
      'Webhooks, execution logs & retry handling (Planned Feature)',
    ],
    previewLabel: 'Illustrative AI & Workflow Panel',
    previewRows: [
      { left: 'Lead Summary', right: 'Concise context from notes & calls' },
      { left: 'Next-Best-Action', right: 'Suggested follow-up timing' },
      { left: 'Campaign Insight', right: 'CPL & qualification explanation' },
      { left: 'Visual Workflow Builder', right: 'Planned' },
    ],
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: BarChart3,
    availability: 'Included & Planned',
    title: 'Connect marketing spend to real sales outcomes',
    description:
      'Review sales analytics, lead analytics, customer analytics, and campaign attribution. Unified multi-channel attribution and Google Ads Analyzer are planned features.',
    features: [
      'Sales analytics, lead analytics & employee performance',
      'Cost per qualified lead & lead-to-deal conversion',
      'Campaign-level revenue attribution where supported',
      'Google Ads Analyzer & Unified Overview (Planned)',
    ],
    previewLabel: 'Illustrative Attribution & Analytics',
    previewRows: [
      { left: 'Lead-to-Deal Funnel', right: 'Stage conversion & velocity' },
      { left: 'Campaign Attribution', right: 'Meta Ads to closed deal view' },
      { left: 'Team Follow-up SLA', right: 'Speed-to-lead & activity tracking' },
      { left: 'Google Ads Analyzer', right: 'Scheduled post-Meta validation' },
    ],
  },
];

export function FeaturedShowcaseSection() {
  const [activeTabId, setActiveTabId] = useState<ShowcaseTabId>('crm-leads');
  const activeTab = SHOWCASE_TABS.find((t) => t.id === activeTabId) ?? SHOWCASE_TABS[0];

  return (
    <section
      id="featured-showcase"
      className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Featured Product Showcase
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Everything you need to manage the entire customer journey.
          </h2>
        </Reveal>

        {/* Interactive Tabs */}
        <div
          role="tablist"
          aria-label="Product showcase areas"
          className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-2 rounded-2xl border border-slate-200 bg-[#FAF9FC] p-2 dark:border-slate-800 dark:bg-slate-900"
        >
          {SHOWCASE_TABS.map((tab) => {
            const selected = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTabId(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm cursor-pointer ${
                  selected
                    ? 'bg-[#6B3FD6] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <tab.icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div
          key={activeTab.id}
          className="animate-hero-in mt-10 grid items-center gap-8 rounded-2xl border border-slate-200 bg-[#FAF9FC] p-6 dark:border-slate-800 dark:bg-slate-900 sm:p-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-6">
            <span className="inline-flex rounded-full bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
              {activeTab.availability}
            </span>
            <h3 className="mt-4 text-2xl font-bold text-slate-950 dark:text-white">
              {activeTab.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-200 sm:text-base">
              {activeTab.description}
            </p>

            <ul className="mt-6 space-y-2.5">
              {activeTab.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-start gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
                >
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                    aria-hidden="true"
                  />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  {activeTab.previewLabel}
                </span>
                <span className="rounded bg-[#F5F1FA] px-2 py-0.5 text-[10px] font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                  Blueprint Preview
                </span>
              </div>
              <div className="mt-4 space-y-2.5">
                {activeTab.previewRows.map((row) => (
                  <div
                    key={row.left}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {row.left}
                    </span>
                    <span className="text-xs text-slate-600 dark:text-slate-300">{row.right}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

