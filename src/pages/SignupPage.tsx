import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SIGNUP_CHECK_EMAIL_MESSAGE } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

const MIN_PASSWORD_LENGTH = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SignupPage() {
  const fullNameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmPasswordId = useId();
  const orgNameId = useId();
  const consentId = useId();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [orgName, setOrgName] = useState('');
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedOrg = orgName.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (trimmedOrg.length < 2 || trimmedOrg.length > 120) {
      setError('Organization name must be between 2 and 120 characters.');
      return;
    }
    if (!consent) {
      setError('You must agree to the Terms and Privacy Policy to continue.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            pending_org_name: trimmedOrg,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
    } catch {
      // Never reveal whether an account exists or leak backend errors.
    } finally {
      setSubmitting(false);
      setSubmitted(true);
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

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
              Start free trial
            </h1>
            <p className="mt-2 text-sm text-[#777486] dark:text-slate-300 sm:text-base">
              Create your Yajamaan CRM workspace with a 14-day free trial.
            </p>
          </div>

          <Card className="border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardHeader className="space-y-1 pb-4">
              <h2 className="text-lg font-bold text-[#252238] dark:text-white">
                Create your account
              </h2>
              <CardDescription className="text-sm text-[#777486] dark:text-slate-300">
                Enter your details below to set up your organization workspace.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {submitted ? (
                <div className="space-y-4">
                  <div
                    role="status"
                    className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
                  >
                    <p>{SIGNUP_CHECK_EMAIL_MESSAGE}</p>
                    <p className="mt-1 text-xs font-normal text-emerald-800 dark:text-emerald-300">
                      Open the confirmation link in your inbox to finish setting up your workspace.
                    </p>
                  </div>
                  <Link
                    to="/login"
                    className="inline-flex h-10 w-full items-center justify-center rounded-md border border-[#E9E5EF] bg-white px-4 text-sm font-medium text-[#252238] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    Back to login
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="space-y-2">
                    <Label htmlFor={fullNameId}>Full name</Label>
                    <Input
                      id={fullNameId}
                      name="fullName"
                      type="text"
                      autoComplete="name"
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      disabled={submitting}
                    />
                  </div>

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

                  <div className="space-y-2">
                    <Label htmlFor={orgNameId}>Organization name</Label>
                    <Input
                      id={orgNameId}
                      name="organizationName"
                      type="text"
                      autoComplete="organization"
                      placeholder="Your company or agency"
                      value={orgName}
                      onChange={(event) => setOrgName(event.target.value)}
                      disabled={submitting}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={passwordId}>Password</Label>
                    <div className="relative">
                      <Input
                        id={passwordId}
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        disabled={submitting}
                        className="pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center rounded-r-md text-[#777486] transition-colors hover:text-[#252238] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6] dark:text-slate-300 dark:hover:text-white cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={confirmPasswordId}>Confirm password</Label>
                    <Input
                      id={confirmPasswordId}
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      disabled={submitting}
                    />
                  </div>

                  <div className="flex items-start gap-2.5 pt-1">
                    <input
                      id={consentId}
                      name="consent"
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                      disabled={submitting}
                      className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-[#6B3FD6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
                    />
                    <label
                      htmlFor={consentId}
                      className="text-xs leading-relaxed text-[#777486] dark:text-slate-300"
                    >
                      I agree to the{' '}
                      <Link
                        to="/terms"
                        className="font-medium text-[#6B3FD6] hover:underline dark:text-purple-300"
                      >
                        Terms
                      </Link>{' '}
                      and{' '}
                      <Link
                        to="/privacy"
                        className="font-medium text-[#6B3FD6] hover:underline dark:text-purple-300"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </label>
                  </div>

                  {error ? (
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                    >
                      {error}
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
                  >
                    {submitting ? 'Creating account…' : 'Start free trial'}
                  </Button>

                  <p className="text-center text-xs text-[#777486] dark:text-slate-300">
                    Already have an account?{' '}
                    <Link
                      to="/login"
                      className="font-medium text-[#6B3FD6] hover:underline dark:text-purple-300"
                    >
                      Sign in
                    </Link>
                  </p>
                </form>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

