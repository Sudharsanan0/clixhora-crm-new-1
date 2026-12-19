import {
  BarChart3,
  Building2,
  Kanban,
  Megaphone,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const FEATURE_SECTIONS = [
  {
    badge: 'Lead Management',
    icon: UserCheck,
    heading: 'Every Lead. One Organized Workspace.',
    items: [
      'Lead capture',
      'Lead timeline',
      'Lead source tracking',
      'Duplicate detection',
      'CSV import/export',
      'Lead assignment',
      'Contact and client management',
    ],
  },
  {
    badge: 'Sales Management',
    icon: Kanban,
    heading: 'Move Every Opportunity Forward.',
    items: [
      'Deals and pipelines',
      'Task management',
      'Appointments',
      'Follow-up reminders',
      'Lead conversion tracking',
      'Sales activity tracking',
    ],
  },
  {
    badge: 'Marketing Intelligence',
    icon: Megaphone,
    heading: 'Understand Which Campaigns Bring Business.',
    items: [
      'Meta Lead Ads synchronization',
      'Campaign reporting & ad spend',
      'Cost per Lead (CPL)',
      'Cost per Qualified Lead',
      'Lead-to-Deal Rate',
      'Campaign performance explanations',
    ],
  },
  {
    badge: 'Employee Performance',
    icon: BarChart3,
    heading: 'Give Your Team Clarity and Direction.',
    items: [
      'Employee lead handling',
      'Follow-up tracking',
      'Sales performance',
      'Employee activity analytics',
      'Individual workspace',
      'Role-based access',
    ],
  },
  {
    badge: 'AI-Powered Insights',
    icon: Sparkles,
    heading: 'Make Better Decisions With AI.',
    items: [
      'AI lead summaries & lead analysis',
      'Meta campaign explanations',
      'Plan-based AI allowances & usage tracking',
      'Advanced AI assistant & drafts (Planned)',
    ],
  },
  {
    badge: 'Organization Management',
    icon: Building2,
    heading: 'Manage Your Business From One Place.',
    items: [
      'Organization management',
      'Employee invitations',
      'Roles and permissions',
      'Tenant isolation',
      'Workspace settings',
      'Data privacy',
    ],
  },
];

export function CoreCapabilitiesSection() {
  return (
    <section
      id="capabilities"
      className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Product Features
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
            From the first lead to the final deal.
          </h2>
          <p className="mt-4 text-base text-[#777486] dark:text-slate-200">
            Every core capability built around the lead-to-revenue workflow for businesses and
            agencies.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURE_SECTIONS.map((sec, idx) => (
            <Reveal key={sec.badge} delayMs={idx * 70}>
              <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-[#FAF9FC] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#6B3FD6]/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#F5F1FA]/70 px-2.5 py-0.5 text-[11px] font-bold text-[#5831B8] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                    {sec.badge}
                  </span>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#6B3FD6] shadow-2xs transition-colors duration-300 group-hover:bg-[#6B3FD6] group-hover:text-white dark:bg-slate-950 dark:text-purple-300">
                    <sec.icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-[#252238] dark:text-white">
                  {sec.heading}
                </h3>

                <ul className="mt-4 space-y-2 border-t border-slate-200/80 pt-4 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-200">
                  {sec.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6B3FD6] dark:bg-purple-300"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
