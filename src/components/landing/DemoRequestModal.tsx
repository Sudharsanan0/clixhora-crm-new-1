import { useEffect, useId, useState, type FormEvent } from 'react';
import { Info, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface DemoRequestModalProps {
  open: boolean;
  onClose: () => void;
}

export function DemoRequestModal({ open, onClose }: DemoRequestModalProps) {
  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const companyId = useId();
  const teamSizeId = useId();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [teamSize, setTeamSize] = useState('1-10');
  const [error, setError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setError('Please enter your name and a valid work email address.');
      setSubmittedNotice(false);
      return;
    }
    setError(null);
    setSubmittedNotice(true);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="animate-dropdown-in relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
              Yajamaan CRM Walkthrough
            </p>
            <h2
              id={titleId}
              className="mt-1 text-xl font-bold text-slate-950 dark:text-white"
            >
              Request a Demo
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Share your workspace details for a guided tour with the Clixhora team.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo request modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={nameId}>Full name</Label>
              <Input
                id={nameId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={emailId}>Work email</Label>
              <Input
                id={emailId}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={companyId}>Company / Agency</Label>
              <Input
                id={companyId}
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Organization name"
              />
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

          {error ? (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="w-full bg-[#6B3FD6] text-white hover:bg-[#5831B8]"
          >
            Submit Demo Request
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
                    No inquiry was sent to a server. Backend demo scheduling and CRM lead capture
                    will be connected in Stage 3.
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </form>
      </div>
    </div>
  );
}

