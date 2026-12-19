export type RoadmapIconKey =
  | 'compass'
  | 'shield'
  | 'database'
  | 'user-plus'
  | 'megaphone'
  | 'building'
  | 'globe'
  | 'sliders'
  | 'workflow';

export interface RoadmapMilestone {
  title: string;
  description: string;
  tags: string[];
  icon: RoadmapIconKey;
}

export const ROADMAP_ROW_ONE: RoadmapMilestone[] = [
  {
    title: 'Discovery & Design',
    description:
      'Product definition, user journeys, architecture planning, design system, and API approval preparation.',
    tags: ['User journeys', 'Design system', 'API prep'],
    icon: 'compass',
  },
  {
    title: 'SaaS Foundation',
    description:
      'Identity architecture, organization management, roles and permissions, tenant isolation, and platform administration.',
    tags: ['Tenant isolation', 'Roles & RBAC', 'Org setup'],
    icon: 'shield',
  },
  {
    title: 'Core CRM',
    description:
      'Leads and contacts, deals and pipelines, tasks and activities, plus notes and global search.',
    tags: ['Leads & contacts', 'Deals & pipelines', 'Global search'],
    icon: 'database',
  },
  {
    title: 'Lead Management',
    description:
      'Lead assignment rules, speed-to-lead tracking, WhatsApp click-to-chat, call logging, and mobile-first experience.',
    tags: ['Assignment rules', 'Speed-to-lead', 'WhatsApp & calls'],
    icon: 'user-plus',
  },
  {
    title: 'Meta Ads & AI Foundation',
    description:
      'Meta Lead Ads integration, campaign reporting, lead quality metrics, AI lead summaries and insights, and trial architecture.',
    tags: ['Meta Lead Ads', 'AI summaries', 'Trial billing'],
    icon: 'megaphone',
  },
];

export const ROADMAP_ROW_TWO: RoadmapMilestone[] = [
  {
    title: 'Workspace & Agency Expansion',
    description:
      'Custom fields, saved views, agency workspace architecture, combined reporting, and client portal planning.',
    tags: ['Custom fields', 'Agency workspaces', 'Client portal'],
    icon: 'building',
  },
  {
    title: 'Google Ads Analyzer',
    description:
      'Google Ads account integration, campaign reporting, keyword and search analysis, and synchronization health.',
    tags: ['Google Ads', 'Keyword analysis', 'Sync health'],
    icon: 'globe',
  },
  {
    title: 'Advanced Governance & AI',
    description:
      'Module versions, feature entitlements, AI usage controls, organization overrides, and usage analytics.',
    tags: ['Entitlements', 'AI controls', 'Usage analytics'],
    icon: 'sliders',
  },
  {
    title: 'Automation & Commercial Readiness',
    description:
      'Workflow automation, unified marketing analytics, advanced attribution, WhatsApp Business API planning, and security readiness.',
    tags: ['Workflow builder', 'Attribution', 'Compliance'],
    icon: 'workflow',
  },
];

