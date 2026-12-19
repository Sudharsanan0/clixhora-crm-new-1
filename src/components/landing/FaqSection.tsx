import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';

const FAQS = [
  {
    question: 'What is Yajamaan CRM?',
    answer:
      'Yajamaan CRM ("One CRM. Every Business.") is a multi-tenant SaaS CRM developed by Clixhora to bring lead management, sales pipelines, WhatsApp/call follow-ups, and Meta campaign reporting into one organized workspace.',
  },
  {
    question: 'Who should use Yajamaan?',
    answer:
      'Yajamaan is built for businesses and agencies that generate leads from Meta (Facebook/Instagram) lead ads, including real estate, education, clinics, local services, and digital marketing agencies.',
  },
  {
    question: 'How does Meta Lead Ads integration work?',
    answer:
      'Connecting your Meta page syncs incoming leads into the CRM with duplicate phone checks, consent capture, automatic assignment, and campaign reporting (spend, leads, CPL, cost per qualified lead, and lead-to-deal rate).',
  },
  {
    question: 'Can I automatically assign leads?',
    answer:
      'Yes. In Professional and Enterprise plans, lead assignment rules route incoming leads by round-robin, source, or campaign alongside speed-to-lead tracking.',
  },
  {
    question: 'Can my employees access their own leads?',
    answer:
      'Yes. Organization Admins invite employees to the mobile-first Employee Portal, where they view their assigned leads, today’s follow-ups, appointments, and tasks based on role permissions.',
  },
  {
    question: 'Does Yajamaan support WhatsApp?',
    answer:
      'Yajamaan supports WhatsApp click-to-chat (wa.me) with reusable message templates and outcome logging from a phone. Full WhatsApp Business API shared inbox functionality is a planned feature.',
  },
  {
    question: 'What AI features are included?',
    answer:
      'Yajamaan includes AI lead summaries, lead analysis, and Meta campaign explanations with plan-based allowances and usage tracking. An advanced AI assistant is a planned feature.',
  },
  {
    question: 'Can I upgrade my subscription?',
    answer:
      'Yes. Organizations can upgrade between Starter (₹1,999/month), Professional (₹4,999/month), and Enterprise (₹9,999/month) via Razorpay subscription billing when billing connects in Stage 10.',
  },
  {
    question: 'Is Google Ads integration available?',
    answer:
      'Google Ads Analyzer (campaign reporting, keyword analysis, and synchronization health) is a planned feature after Meta Lead Ads validation.',
  },
  {
    question: 'Does Yajamaan support agencies?',
    answer:
      'Agency multi-client workspaces, workspace switching, combined reporting, and the read-only client portal are planned features tailored to agency workflows.',
  },
  {
    question: 'How is customer data protected?',
    answer:
      'Yajamaan uses PostgreSQL Row Level Security (RLS) with strict tenant isolation on every organization-owned table, hosted in Mumbai (ap-south-1) for India DPDP data residency.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const baseId = useId();

  return (
    <section
      id="faq"
      className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
            Frequently Asked Questions
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
            Clear answers about Yajamaan CRM.
          </h2>
        </Reveal>

        <Reveal
          delayMs={100}
          className="mt-10 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800"
        >
          {FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            const panelId = `${baseId}-faq-panel-${index}`;
            const buttonId = `${baseId}-faq-btn-${index}`;

            return (
              <div key={faq.question}>
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left text-base font-semibold text-slate-950 transition-colors hover:text-[#6B3FD6] dark:text-white dark:hover:text-purple-300 cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 dark:text-slate-300 ${
                        isOpen ? 'rotate-180 text-[#6B3FD6] dark:text-purple-300' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen ? (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="animate-dropdown-in pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-200"
                  >
                    {faq.answer}
                  </div>
                ) : null}
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
