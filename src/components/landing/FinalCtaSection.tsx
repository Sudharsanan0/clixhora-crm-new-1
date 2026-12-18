import { useId, useState, type FormEvent } from 'react';
import { ArrowRight, Building2, Globe2, Info } from 'lucide-react';
import { Reveal } from '@/components/landing/Reveal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface FinalCtaSectionProps {
  onOpenDemo: () => void;
}

export function FinalCtaSection({ onOpenDemo }: FinalCtaSectionProps) {
  const nameId = useId();
  const companyId = useId();
  const emailId = useId();
  const phoneId = useId();
  const industryId = useId();
  const teamSizeId = useId();
  const messageId = useId();

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [industry, setIndustry] = useState('Digital Marketing Agency');
  const [teamSize, setTeamSize] = useState('1-10');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !company.trim() || !email.trim() || !email.includes('@')) {
      setError('Please enter your full name, company name, and a valid business email.');
      setSubmittedNotice(false);
      return;
    }
    setError(null);
    setSubmittedNotice(true);
  }

  return (
    <section
      id="request-demo"
      className="border-b border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-950 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left column: Contact info */}
          <Reveal className="flex flex-col lg:col-span-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
                Contact &amp; Demo
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
                Let&apos;s Make Your Business More Organized.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#777486] dark:text-slate-200">
                See how Yajamaan can help your team manage leads, sales and customer relationships.
              </p>

              <div className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-200">
                <div className="flex items-center gap-2.5">
                  <Building2
                    className="h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                    aria-hidden="true"
                  />
                  <span>Developed by Clixhora Digital Marketing Agency</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Globe2
                    className="h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                    aria-hidden="true"
                  />
                  <span>Built for India-first businesses &amp; agencies</span>
                </div>
              </div>

              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOpenDemo}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-[#252238] transition-colors hover:bg-[#F5F1FA] hover:text-[#6B3FD6] dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span>Open Quick Demo Modal</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </Reveal>

          {/* Right column: Full Contact & Demo Request Form */}
          <Reveal delayMs={120} className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-[#FAF9FC] p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
              <h3 className="text-xl font-bold text-[#252238] dark:text-white">
                Request a Demo
              </h3>
              <p className="mt-1 text-sm text-[#777486] dark:text-slate-300">
                Share your business details and our team will prepare a tailored walkthrough.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={nameId}>Full name</Label>
                    <Input
                      id={nameId}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={companyId}>Company name</Label>
                    <Input
                      id={companyId}
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Organization or agency"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={emailId}>Business email</Label>
                    <Input
                      id={emailId}
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={phoneId}>Phone number</Label>
                    <Input
                      id={phoneId}
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXXXXXXX"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={industryId}>Industry</Label>
                    <select
                      id={industryId}
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <option value="Digital Marketing Agency">Digital Marketing Agency</option>
                      <option value="Real Estate">Real Estate</option>
                      <option value="Education">Education</option>
                      <option value="Clinic / Healthcare">Clinic / Healthcare</option>
                      <option value="Local Service Business">Local Service Business</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={teamSizeId}>Team size</Label>
                    <select
                      id={teamSizeId}
                      value={teamSize}
                      onChange={(e) => setTeamSize(e.target.value)}
                      className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      <option value="1-10">1–10 team members</option>
                      <option value="11-50">11–50 team members</option>
                      <option value="51+">51+ team members</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={messageId}>Message</Label>
                  <textarea
                    id={messageId}
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your Meta Lead Ads volume, sales team, or follow-up workflow..."
                    className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  />
                </div>

                {error ? (
                  <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {error}
                  </p>
                ) : null}

                <Button
                  type="submit"
                  className="w-full bg-[#6B3FD6] text-white hover:bg-[#5831B8]"
                >
                  Request a Demo
                </Button>

                {submittedNotice ? (
                  <div
                    role="status"
                    className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-100"
                  >
                    <div className="flex items-start gap-2">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-semibold">
                          Demo request backend is not connected yet (Stage 3).
                        </p>
                        <p className="mt-1 leading-relaxed">
                          No inquiry was sent to a server. Backend demo scheduling and CRM lead
                          capture will be connected in Stage 3.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}
              </form>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
