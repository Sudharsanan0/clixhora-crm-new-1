import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FORGOT_PASSWORD_MESSAGE } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

export function ForgotPasswordPage() {
  const emailId = useId();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!email.trim()) return;

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/reset-password`;
      await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    } catch {
      // Intentionally swallow errors to avoid revealing whether an account exists.
    } finally {
      setSubmitted(true);
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9FC] text-[#252238] dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-[#E9E5EF] bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            aria-label="Yajamaan CRM home"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
          >
            <BrandLogo className="h-11 w-auto object-contain sm:h-12" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
              Forgot password
            </CardTitle>
            <CardDescription className="text-[#777486] dark:text-slate-300">
              Enter your work email and we&apos;ll send you a link to reset your password.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor={emailId}>Work email</Label>
                <Input
                  id={emailId}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting}
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
              >
                {submitting ? 'Sending…' : 'Send reset link'}
              </Button>
            </form>

            {submitted ? (
              <div
                role="status"
                className="flex items-start gap-2 rounded-lg border border-[#6B3FD6]/25 bg-[#F5F1FA] p-3 text-sm text-[#252238] dark:border-purple-400/30 dark:bg-[#6B3FD6]/20 dark:text-slate-100"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                  aria-hidden="true"
                />
                <p>{FORGOT_PASSWORD_MESSAGE}</p>
              </div>
            ) : null}

            <div className="pt-1">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B3FD6] hover:text-[#5831B8] hover:underline dark:text-purple-300 dark:hover:text-purple-200"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to login</span>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

