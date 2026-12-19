import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { NavIcon } from '@/components/NavIcon';
import { Reveal } from '@/components/landing/Reveal';
import {
  EMPLOYEE_NAVIGATION,
  ORGANIZATION_NAVIGATION,
  type PortalNavigationConfig,
} from '@/config/navigation';

type PublicPortalId = 'organization' | 'employee';

interface PortalDetail {
  id: PublicPortalId;
  label: string;
  audience: string;
  summary: string;
  highlights: string[];
  config: PortalNavigationConfig;
}

const PORTALS: PortalDetail[] = [
  {
    id: 'organization',
    label: 'Organization Admin',
    audience: 'For business owners and administrators',
    summary:
      'Run daily sales pipelines, marketing attribution, team assignments, business documents, and workspace settings from one central admin portal.',
    highlights: [
      'Leads and clients',
      'Sales pipelines',
      'Marketing',
      'Communication',
      'Business management',
      'Analytics',
      'Employee management',
      'Workspace settings',
    ],
    config: ORGANIZATION_NAVIGATION,
  },
  {
    id: 'employee',
    label: 'Employee Portal',
    audience: 'For everyday team members',
    summary:
      'A focused, mobile-first workspace with a 5-tab bottom bar on phones so sales and account staff stay on top of follow-ups, leads, and meetings.',
    highlights: [
      'Personal leads and clients',
      'Appointments',
      'Follow-ups',
      'Tasks',
      'Communication',
      'Documents',
      'Personal workspace',
    ],
    config: EMPLOYEE_NAVIGATION,
  },
];

export interface PortalsShowcaseSectionProps {
  onOpenDemo: () => void;
}

export function PortalsShowcaseSection({ onOpenDemo }: PortalsShowcaseSectionProps) {
  const [activeId, setActiveId] = useState<PublicPortalId>('organization');
  const activePortal = PORTALS.find((p) => p.id === activeId) ?? PORTALS[0];

  return (
    <section
      id="portals"
      className="border-b border-slate-200 bg-[#FAF9FC] py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Role-Based Architecture
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            One platform. Two connected experiences.
          </h2>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-200">
            Organization leaders and everyday team members each get an interface tailored to their
            workflow — connected inside the same workspace.
          </p>
        </Reveal>

        {/* Portal selector tabs */}
        <div
          role="tablist"
          aria-label="Yajamaan CRM portals"
          className="mx-auto mt-10 flex max-w-md justify-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-slate-900"
        >
          {PORTALS.map((portal) => {
            const selected = portal.id === activeId;
            return (
              <button
                key={portal.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(portal.id)}
                className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  selected
                    ? 'bg-[#6B3FD6] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {portal.label}
              </button>
            );
          })}
        </div>

        {/* Active Portal Showcase */}
        <div
          key={activePortal.id}
          className="animate-hero-in mt-10 grid items-start gap-8 lg:grid-cols-12"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
              {activePortal.audience}
            </p>
            <h3 className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
              {activePortal.label}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-200">
              {activePortal.summary}
            </p>

            <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {activePortal.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-100"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenDemo}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6B3FD6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5831B8] cursor-pointer"
              >
                <span>Request a Demo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Real navigation structure preview */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {activePortal.config.portalTitle} · Live Menu Structure
              </span>
              <span className="rounded-full bg-[#F5F1FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                {activePortal.config.groups.length} Navigation Groups
              </span>
            </div>

            <div className="grid sm:grid-cols-[220px_1fr]">
              <div className="border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:border-r sm:border-b-0">
                <BrandLogo className="h-7 w-auto object-contain" />
                <div className="mt-4 space-y-3">
                  {activePortal.config.groups.slice(0, 4).map((group, gIdx) => (
                    <div key={group.heading}>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                        {group.heading}
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {group.items.slice(0, 3).map((item, iIdx) => (
                          <li
                            key={item.path}
                            className={`flex items-center gap-2 rounded-md px-2 py-1 text-xs ${
                              gIdx === 0 && iIdx === 0
                                ? 'bg-[#6B3FD6] font-semibold text-white'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            <NavIcon name={item.icon} className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#FAF9FC] p-5 dark:bg-slate-950">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                  Included Menu Areas
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {activePortal.config.groups.map((group) => (
                    <div
                      key={group.heading}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <p className="text-xs font-bold text-slate-950 dark:text-white">
                        {group.heading}
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        {group.items
                          .slice(0, 4)
                          .map((i) => i.label)
                          .join(' · ')}
                        {group.items.length > 4 ? ` +${group.items.length - 4} more` : ''}
                      </p>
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
