import {
  Building2,
  GraduationCap,
  Megaphone,
  Stethoscope,
} from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const SEGMENT_BADGES = [
  { label: 'Agencies & Lead Ads', icon: Megaphone, bg: 'bg-[#6B3FD6] text-white' },
  { label: 'Real Estate', icon: Building2, bg: 'bg-[#F5F1FA] text-[#5831B8]' },
  { label: 'Education', icon: GraduationCap, bg: 'bg-[#F5F1FA] text-[#6B3FD6]' },
  { label: 'Clinics & Services', icon: Stethoscope, bg: 'bg-[#5831B8] text-white' },
];

export function TrustStripSection() {
  return (
    <section
      aria-label="Business focus"
      className="bg-white py-8 dark:bg-slate-950 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto flex w-fit flex-wrap items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex -space-x-2.5" aria-hidden="true">
              {SEGMENT_BADGES.map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full ring-2 ring-white dark:ring-slate-900 ${item.bg}`}
                >
                  <item.icon className="h-3.5 w-3.5" />
                </span>
              ))}
            </div>

            <span
              aria-hidden="true"
              className="hidden h-7 w-px bg-slate-200 dark:bg-slate-800 sm:block"
            />

            <div className="text-center sm:text-left">
              <p className="text-xs font-bold text-[#252238] dark:text-white">
                Yajamaan CRM · One CRM. Every Business.
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                Built for growing businesses
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
