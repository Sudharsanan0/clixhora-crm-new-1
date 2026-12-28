import { useId, useMemo, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { parseAuthUrlError } from '@/lib/auth-url';
import { supabase } from '@/lib/supabase';

const MIN_PASSWORD_LENGTH = 8;
const INVALID_RESET_LINK_MESSAGE =
  'This password reset link is invalid or may have expired. Please request a new reset link.';

export function ResetPasswordPage() {
  const passwordId = useId();
  const confirmId = useId();
  const navigate = useNavigate();
  const location = useLocation();

  const urlError = useMemo(
    () => parseAuthUrlError(location.search, location.hash),
    [location.hash, location.search],
  );

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError ? INVALID_RESET_LINK_MESSAGE : null,
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError('Could not update password. Your reset link may have expired.');
        return;
      }
      navigate('/login', { replace: true });
    } catch {
      setError('Could not update password. Please try again.');
    } finally {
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
              Set a new password
            </CardTitle>
            <CardDescription className="text-[#777486] dark:text-slate-300">
              Choose a strong password with at least {MIN_PASSWORD_LENGTH} characters.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-2">
                <Label htmlFor={passwordId}>New password</Label>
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
                    className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center rounded-r-md text-[#777486] transition-colors hover:text-[#252238] dark:text-slate-300 dark:hover:text-white cursor-pointer"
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
                <Label htmlFor={confirmId}>Confirm new password</Label>
                <Input
                  id={confirmId}
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={submitting}
                />
              </div>

              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                >
                  <p>{error}</p>
                  {urlError ? (
                    <p className="mt-2 text-xs font-normal">
                      <Link
                        to="/forgot-password"
                        className="font-semibold text-red-900 underline hover:no-underline dark:text-red-100"
                      >
                        Request a new reset link
                      </Link>{' '}
                      or{' '}
                      <Link
                        to="/login"
                        className="font-semibold text-red-900 underline hover:no-underline dark:text-red-100"
                      >
                        back to login
                      </Link>
                      .
                    </p>
                  ) : null}
                </div>
              ) : null}

              <Button
                type="submit"
                disabled={submitting}
                className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
              >
                {submitting ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

