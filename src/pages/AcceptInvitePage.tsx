import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  resolvePostLoginDestination,
  useAuth,
  type PortalType,
} from '@/lib/auth-context';
import { parseAuthUrlError } from '@/lib/auth-url';
import { supabase } from '@/lib/supabase';

const MIN_PASSWORD_LENGTH = 8;
export const EXPIRED_INVITE_MESSAGE =
  'This invitation link has expired. Ask your administrator to send it again.';
export const ACTIVATE_INVITE_ERROR_MESSAGE =
  'We could not activate your invitation right now. Please contact your administrator or try again.';

function getLinkType(search: string, hash: string): string | null {
  const cleanSearch = search.startsWith('?') ? search.slice(1) : search;
  const cleanHash = hash.startsWith('#') ? hash.slice(1) : hash;
  return (
    new URLSearchParams(cleanSearch).get('type') ??
    new URLSearchParams(cleanHash).get('type')
  );
}

function isNewInvitedUser(
  user: { invited_at?: string | null; user_metadata?: Record<string, unknown> },
  linkType: string | null,
): boolean {
  if (linkType === 'invite') {
    return true;
  }
  if (linkType === 'magiclink' || linkType === 'email') {
    return false;
  }
  if (user.user_metadata?.password_set === true) {
    return false;
  }
  return Boolean(user.invited_at);
}

export interface AcceptInvitePageProps {
  expectedPortal: PortalType;
}

export function AcceptInvitePage({ expectedPortal }: AcceptInvitePageProps) {
  const passwordId = useId();
  const confirmId = useId();
  const navigate = useNavigate();
  const location = useLocation();
  const { session, loading, refreshPortalAccess } = useAuth();

  const urlError = useMemo(
    () => parseAuthUrlError(location.search, location.hash),
    [location.hash, location.search],
  );
  const linkType = useMemo(
    () => getLinkType(location.search, location.hash),
    [location.hash, location.search],
  );

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(
    urlError ? EXPIRED_INVITE_MESSAGE : null,
  );
  const autoActivateStartedRef = useRef(false);

  const activateAndRedirect = useCallback(async () => {
    setActivating(true);
    setError(null);
    try {
      const { error: rpcError } = await supabase.rpc('activate_my_invitation');
      if (rpcError) {
        setError(ACTIVATE_INVITE_ERROR_MESSAGE);
        setActivating(false);
        return;
      }

      const refreshed = await refreshPortalAccess();
      const orgs = refreshed?.organizations ?? [];
      if (orgs.length === 1) {
        navigate(orgs[0].portal_type === 'admin' ? '/organization' : '/employee', {
          replace: true,
        });
        return;
      }
      if (orgs.length > 1) {
        const matchingPortal = orgs.find((o) => o.portal_type === expectedPortal);
        if (matchingPortal) {
          navigate(expectedPortal === 'admin' ? '/organization' : '/employee', {
            replace: true,
          });
          return;
        }
      }
      navigate(resolvePostLoginDestination(refreshed), { replace: true });
    } catch {
      setError(ACTIVATE_INVITE_ERROR_MESSAGE);
      setActivating(false);
    }
  }, [expectedPortal, navigate, refreshPortalAccess]);

  const needsPassword = Boolean(
    session && isNewInvitedUser(session.user, linkType),
  );

  useEffect(() => {
    if (urlError || loading || !session || needsPassword || autoActivateStartedRef.current) {
      return;
    }
    autoActivateStartedRef.current = true;
    void activateAndRedirect();
  }, [activateAndRedirect, loading, needsPassword, session, urlError]);

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || activating) return;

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
      const { error: updateError } = await supabase.auth.updateUser({
        password,
        data: { password_set: true },
      });
      if (updateError) {
        setError(EXPIRED_INVITE_MESSAGE);
        return;
      }
      await activateAndRedirect();
    } catch {
      setError(ACTIVATE_INVITE_ERROR_MESSAGE);
    } finally {
      setSubmitting(false);
    }
  }

  const portalLabel =
    expectedPortal === 'admin' ? 'Organization Admin' : 'Employee Portal';

  const isExpiredOrMissing = Boolean(urlError) || (!loading && !session);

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
          {loading ? (
            <CardContent className="py-10 text-center">
              <p role="status" aria-live="polite" className="text-sm text-[#777486] dark:text-slate-300">
                Verifying your invitation…
              </p>
            </CardContent>
          ) : isExpiredOrMissing ? (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
                  Invitation expired
                </CardTitle>
                <CardDescription className="text-[#777486] dark:text-slate-300">
                  We could not verify this invitation link for {portalLabel}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                >
                  {EXPIRED_INVITE_MESSAGE}
                </p>
                <Link
                  to="/login"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white hover:bg-[#5831B8]"
                >
                  Back to login
                </Link>
              </CardContent>
            </>
          ) : needsPassword ? (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
                  Set your password
                </CardTitle>
                <CardDescription className="text-[#777486] dark:text-slate-300">
                  Create a password (at least {MIN_PASSWORD_LENGTH} characters) to join your workspace.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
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
                        disabled={submitting || activating}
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
                    <Label htmlFor={confirmId}>Confirm password</Label>
                    <Input
                      id={confirmId}
                      name="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      disabled={submitting || activating}
                    />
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
                    disabled={submitting || activating}
                    className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
                  >
                    {submitting || activating ? 'Activating…' : 'Set password & join'}
                  </Button>
                </form>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
                  Activating your invitation
                </CardTitle>
                <CardDescription className="text-[#777486] dark:text-slate-300">
                  Joining {portalLabel}…
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error ? (
                  <>
                    <p
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                    >
                      {error}
                    </p>
                    <Link
                      to="/login"
                      className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white hover:bg-[#5831B8]"
                    >
                      Back to login
                    </Link>
                  </>
                ) : (
                  <p role="status" aria-live="polite" className="text-sm text-[#777486] dark:text-slate-300">
                    Please wait while we activate your workspace access…
                  </p>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}

