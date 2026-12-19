import { ArrowRight, Check } from 'lucide-react';
import {
  calculateYearlyTotals,
  formatInr,
  type BillingCycle,
  type PricingPlan,
} from '@/config/pricing';
import { cn } from '@/lib/utils';

export interface PricingCardProps {
  plan: PricingPlan;
  billingCycle: BillingCycle;
  onAction: (plan: PricingPlan) => void;
}

export function PricingCard({ plan, billingCycle, onAction }: PricingCardProps) {
  const isCustom = plan.id === 'custom' || plan.monthlyPriceInr === undefined;
  const isHighlighted = Boolean(plan.popular);

  const yearlyTotals =
    !isCustom && plan.monthlyPriceInr !== undefined
      ? calculateYearlyTotals(plan.monthlyPriceInr)
      : null;

  return (
    <article
      className={cn(
        'flex h-full flex-col justify-between rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1',
        isCustom
          ? 'border-[#6B3FD6]/35 bg-[#F5F1FA]/65 shadow-xs hover:border-[#6B3FD6] hover:shadow-md dark:border-[#6B3FD6]/50 dark:bg-slate-900'
          : isHighlighted
            ? 'border-[#6B3FD6] bg-white shadow-lg ring-1 ring-[#6B3FD6]/30 dark:bg-slate-900'
            : 'border-slate-200 bg-white shadow-xs hover:border-[#6B3FD6]/40 hover:shadow-md dark:border-slate-800 dark:bg-slate-900',
      )}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-[#252238] dark:text-white">{plan.name}</h3>
          {plan.trialBadge ? (
            <span className="rounded-full bg-[#6B3FD6]/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200">
              {plan.trialBadge}
            </span>
          ) : null}
        </div>

        <div className="mt-4 min-h-[76px]">
          {isCustom ? (
            <>
              <p className="text-2xl font-bold tracking-tight text-[#5831B8] dark:text-purple-200 sm:text-3xl">
                {plan.customPriceLabel}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                {plan.customPeriodLabel}
              </p>
            </>
          ) : billingCycle === 'monthly' ? (
            <>
              <p className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-3xl">
                {formatInr(plan.monthlyPriceInr!)}
                <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
                  /month
                </span>
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-300">
                Billed monthly
              </p>
            </>
          ) : (
            yearlyTotals && (
              <>
                <div className="flex flex-wrap items-baseline gap-2">
                  <p className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-3xl">
                    {formatInr(yearlyTotals.yearlyInr)}
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-300">
                      /year
                    </span>
                  </p>
                  <span className="text-xs font-medium text-slate-400 line-through">
                    {formatInr(yearlyTotals.originalAnnualInr)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#6B3FD6] dark:text-purple-300">
                  {formatInr(yearlyTotals.equivalentMonthlyInr)}/mo · Save{' '}
                  {formatInr(yearlyTotals.savingsInr)} (15%)
                </p>
              </>
            )
          )}
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-200">
          {plan.description}
        </p>

        <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5 dark:border-slate-800">
          {plan.features.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
            >
              <Check
                className="mt-0.5 h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                aria-hidden="true"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      {plan.ctaHref ? (
        <a
          href={plan.ctaHref}
          className="mt-8 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#6B3FD6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#5831B8]"
        >
          <span>{plan.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      ) : (
        <button
          type="button"
          onClick={() => onAction(plan)}
          className={cn(
            'mt-8 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer',
            isHighlighted
              ? 'bg-[#6B3FD6] text-white hover:bg-[#5831B8]'
              : 'border border-slate-300 bg-white text-slate-900 hover:bg-[#F5F1FA] hover:text-[#6B3FD6] dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-[#6B3FD6]/20',
          )}
        >
          <span>{plan.ctaLabel}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </article>
  );
}
