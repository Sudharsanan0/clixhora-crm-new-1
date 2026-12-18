import { cn } from '@/lib/utils';

export interface PricingTabProps {
  text: string;
  selected: boolean;
  onSelect: () => void;
  badge?: string;
}

export function PricingTab({ text, selected, onSelect, badge }: PricingTabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onSelect}
      className={cn(
        'inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm cursor-pointer',
        selected
          ? 'bg-[#6B3FD6] text-white shadow-xs'
          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
      )}
    >
      <span>{text}</span>
      {badge ? (
        <span
          className={cn(
            'rounded-full px-2 py-0.5 text-[10px] font-bold',
            selected
              ? 'bg-[#E5B85C]/25 text-white'
              : 'border border-[#E5B85C]/60 bg-[#F5F1FA] text-[#6B3FD6] dark:border-[#E5B85C]/40 dark:bg-[#6B3FD6]/25 dark:text-purple-200',
          )}
        >
          {badge}
        </span>
      ) : null}
    </button>
  );
}

