export type BillingCycle = 'monthly' | 'yearly';

export type PlanTierId = 'starter' | 'professional' | 'enterprise' | 'custom';

export interface PricingPlan {
  id: PlanTierId;
  name: string;
  monthlyPriceInr?: number;
  customPriceLabel?: string;
  customPeriodLabel?: string;
  trialBadge?: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref?: string;
  popular?: boolean;
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function calculateYearlyTotals(monthlyPriceInr: number) {
  const originalAnnualInr = monthlyPriceInr * 12;
  const yearlyInr = Math.round(originalAnnualInr * 0.85);
  const equivalentMonthlyInr = Math.round(yearlyInr / 12);
  const savingsInr = originalAnnualInr - yearlyInr;
  return {
    originalAnnualInr,
    yearlyInr,
    equivalentMonthlyInr,
    savingsInr,
  };
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyPriceInr: 1999,
    description: 'For businesses getting started with organized lead management and Meta Lead Ads.',
    features: [
      'Core CRM (leads, contacts, clients)',
      'Appointments, tasks & notes',
      'One sales pipeline & basic dashboards',
      'Meta Lead Ads sync & basic reporting',
      'WhatsApp click-to-chat',
      'Basic employee management',
    ],
    ctaLabel: 'Request a Demo',
  },
  {
    id: 'professional',
    name: 'Professional',
    monthlyPriceInr: 4999,
    popular: true,
    description: 'For growing teams that need assignment automation, SLA tracking, and AI analysis.',
    features: [
      'Everything in Starter',
      'Advanced leads & pipelines',
      'Assignment automation & Speed-to-Lead SLA',
      'Employee analytics & multiple teams',
      'Advanced Meta Ads Analyzer',
      'AI lead analysis & custom fields',
    ],
    ctaLabel: 'Request a Demo',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPriceInr: 9999,
    description: 'For organizations requiring departments, advanced analytics, and governance.',
    features: [
      'Everything in Professional',
      'Advanced permissions & departments',
      'Advanced analytics & automation (Planned)',
      'Google Ads Analyzer (Planned)',
      'Advanced AI & API access (Planned)',
      'Advanced audit logs & priority support',
    ],
    ctaLabel: 'Request a Demo',
  },
  {
    id: 'custom',
    name: 'Custom Plan',
    customPriceLabel: "Let's Talk",
    customPeriodLabel: 'Tailored to your business',
    description:
      "Need a CRM workspace tailored to your business requirements? Let's discuss a plan that fits your organization.",
    features: [
      'Custom business requirements',
      'Flexible workspace & module configuration',
      'Custom team & permission structure',
      'Multi-workspace & agency discussions',
      'Tailored onboarding & walkthrough',
      'Custom commercial proposal',
      'Contact-based pricing',
    ],
    ctaLabel: 'Contact Us',
    ctaHref: '#request-demo',
  },
];
