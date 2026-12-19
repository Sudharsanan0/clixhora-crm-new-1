import { useState } from 'react';
import { Reveal } from '@/components/landing/Reveal';
import { PricingCard } from '@/components/ui/pricing-card';
import { PricingTab } from '@/components/ui/pricing-tab';
import { PRICING_PLANS, type BillingCycle, type PricingPlan } from '@/config/pricing';

export interface PricingSectionProps {
  onOpenDemo: (planName?: string) => void;
}

export function PricingSection({ onOpenDemo }: PricingSectionProps) {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');

  function handleAction(plan: PricingPlan) {
    onOpenDemo(plan.name);
  }

  return (
    <section
      id="pricing"
      className="border-b border-slate-200 bg-[#FAF9FC] py-16 dark:border-slate-800 dark:bg-slate-900/50 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Pricing &amp; Plans
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
            Simple pricing in INR.
          </h2>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-200 sm:text-base">
            Choose the workspace plan that fits your business.
          </p>
        </Reveal>

        {/* Monthly / Yearly billing toggle */}
        <div
          role="tablist"
          aria-label="Billing frequency"
          className="mx-auto mt-8 flex w-fit items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
        >
          <PricingTab
            text="MONTHLY"
            selected={billingCycle === 'monthly'}
            onSelect={() => setBillingCycle('monthly')}
          />
          <PricingTab
            text="YEARLY"
            badge="SAVE 15%"
            selected={billingCycle === 'yearly'}
            onSelect={() => setBillingCycle('yearly')}
          />
        </div>

        {/* Four Pricing Cards: Starter, Professional, Enterprise, Custom Plan */}
        <div
          key={billingCycle}
          className="animate-hero-in mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4"
        >
          {PRICING_PLANS.map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              billingCycle={billingCycle}
              onAction={handleAction}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
