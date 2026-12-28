import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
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
import { GENERIC_LOGIN_ERROR, useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

export const MFA_INVALID_CODE_ERROR = 'Invalid code. Try again.';
export const MFA_MAX_ATTEMPTS_ERROR = 'Too many invalid attempts. Please sign in again.';
export const MFA_MAX_ATTEMPTS = 5;
export const SUPER_ADMIN_IDLE_LOGOUT_MESSAGE = 'Signed out for security.';

type LoginStep = 'credentials' | 'loading-mfa' | 'enroll' | 'verify';

interface LocationState {
  notice?: string;
}

interface TotpFactorSummary {
  id: string;
  factor_type?: string;
  status?: string;
}

export function SuperAdminLoginPage() {
  const emailId = useId();
  const passwordId = useId();
  const codeId = useId();
  const navigate = useNavigate();
  const location = useLocation();
  const { session, portalAccess, loading, accessLoading, signIn, signOut } = useAuth();

  const initialNotice = (location.state as LocationState | null)?.notice ?? null;

  const [step, setStep] = useState<LoginStep>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState('');
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const autoCheckRanRef = useRef(false);

  // Add <meta name="robots" content="noindex"> while this hidden route is mounted.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex';
    meta.setAttribute('data-super-admin-noindex', 'true');
    document.head.appendChild(meta);
    return () => {
      meta.remove();
    };
  }, []);

  const resetToCredentials = useCallback(
    async (nextError: string | null) => {
      try {
        await signOut();
      } finally {
        autoCheckRanRef.current = false;
        setStep('credentials');
        setCode('');
        setFactorId(null);
        setQrCode(null);
        setSecret(null);
        setAttempts(0);
        setPassword('');
        setError(nextError);
      }
    },
    [signOut],
  );

  const beginMfaFlow = useCallback(async () => {
    setStep('loading-mfa');
    setError(null);
    setCode('');
    setAttempts(0);

    try {
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData?.currentLevel === 'aal2') {
        navigate('/super-admin', { replace: true });
        return;
      }

      const { data: factorsData, error: listError } = await supabase.auth.mfa.listFactors();
      if (listError) {
        await resetToCredentials(GENERIC_LOGIN_ERROR);
        return;
      }

      const totpFactors: TotpFactorSummary[] = Array.isArray(factorsData?.totp)
        ? factorsData.totp
        : Array.isArray(factorsData?.all)
          ? factorsData.all.filter((f) => f.factor_type === 'totp')
          : [];

      const verifiedFactor = totpFactors.find((f) => f.status === 'verified');
      if (verifiedFactor) {
        setFactorId(verifiedFactor.id);
        setQrCode(null);
        setSecret(null);
        setStep('verify');
        return;
      }

      // Unenroll any stale unverified TOTP factors before enrolling a new one.
      const unverifiedFactors = totpFactors.filter((f) => f.status !== 'verified');
      for (const stale of unverifiedFactors) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id });
      }

      const { data: enrollData, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Yajamaan Super Admin',
      });

      if (enrollError || !enrollData?.id || !enrollData.totp?.qr_code || !enrollData.totp?.secret) {
        await resetToCredentials(GENERIC_LOGIN_ERROR);
        return;
      }

      setFactorId(enrollData.id);
      setQrCode(enrollData.totp.qr_code);
      setSecret(enrollData.totp.secret);
      setStep('enroll');
    } catch {
      await resetToCredentials(GENERIC_LOGIN_ERROR);
    }
  }, [navigate, resetToCredentials]);

  // If the user already holds a platform-user session at aal1 (e.g. redirected by guard),
  // move directly into the MFA step instead of stalling on the password form.
  useEffect(() => {
    if (loading || accessLoading || step !== 'credentials' || submitting) {
      return;
    }
    if (!session || !portalAccess?.is_platform_user || autoCheckRanRef.current) {
      return;
    }
    autoCheckRanRef.current = true;
    void beginMfaFlow();
  }, [accessLoading, beginMfaFlow, loading, portalAccess?.is_platform_user, session, step, submitting]);

  async function handleCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setNotice(null);

    if (!email.trim() || !password) {
      setError(GENERIC_LOGIN_ERROR);
      return;
    }

    setError(null);
    setSubmitting(true);
    autoCheckRanRef.current = true;

    try {
      const result = await signIn(email, password);
      if (result.error) {
        setError(GENERIC_LOGIN_ERROR);
        return;
      }

      if (!result.access?.is_platform_user) {
        await signOut();
        setError(GENERIC_LOGIN_ERROR);
        return;
      }

      await beginMfaFlow();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMfaSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !factorId) return;

    const trimmedCode = code.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      if (nextAttempts >= MFA_MAX_ATTEMPTS) {
        await resetToCredentials(MFA_MAX_ATTEMPTS_ERROR);
        return;
      }
      setError(MFA_INVALID_CODE_ERROR);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      let verifyError: unknown = null;

      if (step === 'enroll') {
        const result = await supabase.auth.mfa.challengeAndVerify({
          factorId,
          code: trimmedCode,
        });
        verifyError = result.error;
      } else {
        const challengeResult = await supabase.auth.mfa.challenge({ factorId });
        if (challengeResult.error || !challengeResult.data?.id) {
          verifyError = challengeResult.error ?? new Error('Challenge failed');
        } else {
          const verifyResult = await supabase.auth.mfa.verify({
            factorId,
            challengeId: challengeResult.data.id,
            code: trimmedCode,
          });
          verifyError = verifyResult.error;
        }
      }

      if (verifyError) {
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setCode('');
        if (nextAttempts >= MFA_MAX_ATTEMPTS) {
          await resetToCredentials(MFA_MAX_ATTEMPTS_ERROR);
          return;
        }
        setError(MFA_INVALID_CODE_ERROR);
        return;
      }

      const { data: aalData, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalError || aalData?.currentLevel !== 'aal2') {
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setCode('');
        if (nextAttempts >= MFA_MAX_ATTEMPTS) {
          await resetToCredentials(MFA_MAX_ATTEMPTS_ERROR);
          return;
        }
        setError(MFA_INVALID_CODE_ERROR);
        return;
      }

      navigate('/super-admin', { replace: true });
    } catch {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      setCode('');
      if (nextAttempts >= MFA_MAX_ATTEMPTS) {
        await resetToCredentials(MFA_MAX_ATTEMPTS_ERROR);
        return;
      }
      setError(MFA_INVALID_CODE_ERROR);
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

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#E5B85C]/50 bg-[#F5F1FA] px-3 py-1 text-xs font-medium text-[#252238] dark:border-[#E5B85C]/30 dark:bg-slate-800 dark:text-amber-200">
              <ShieldCheck className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
              <span>Internal Platform Access</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
              Super Admin Login
            </h1>
            <p className="mt-2 text-sm text-[#777486] dark:text-slate-300">
              Restricted access for Yajamaan CRM platform administrators. MFA is required.
            </p>
          </div>

          <Card className="border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {step === 'credentials' ? (
              <>
                <CardHeader className="space-y-1 pb-4">
                  <h2 className="text-lg font-bold text-[#252238] dark:text-white">Sign in</h2>
                  <CardDescription className="text-sm text-[#777486] dark:text-slate-300">
                    Enter your platform administrator credentials to continue to verification.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleCredentialsSubmit} className="space-y-4" noValidate>
                    {notice ? (
                      <p
                        role="status"
                        className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200"
                      >
                        {notice}
                      </p>
                    ) : null}

                    <div className="space-y-2">
                      <Label htmlFor={emailId}>Email</Label>
                      <Input
                        id={emailId}
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="admin@yajamaan.internal"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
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
                          autoComplete="current-password"
                          placeholder="Enter your password"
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
                      {submitting ? 'Signing in…' : 'Continue'}
                    </Button>
                  </form>
                </CardContent>
              </>
            ) : null}

            {step === 'loading-mfa' ? (
              <CardContent className="py-10 text-center">
                <p role="status" className="text-sm font-medium text-[#777486] dark:text-slate-300">
                  Checking multi-factor authentication…
                </p>
              </CardContent>
            ) : null}

            {step === 'enroll' ? (
              <>
                <CardHeader className="space-y-1 pb-4">
                  <div className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Set up authenticator</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#252238] dark:text-white">
                    Enrol TOTP MFA
                  </h2>
                  <CardDescription className="text-sm text-[#777486] dark:text-slate-300">
                    Scan this QR code with your authenticator app or enter the secret manually,
                    then enter the 6-digit code to verify.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {qrCode ? (
                    <div className="flex justify-center rounded-lg border border-[#E9E5EF] bg-white p-4 dark:border-slate-700">
                      <img
                        src={qrCode}
                        alt="TOTP authenticator QR code"
                        className="h-44 w-44 object-contain"
                      />
                    </div>
                  ) : null}

                  {secret ? (
                    <div className="space-y-1 rounded-lg border border-[#E9E5EF] bg-[#FAF9FC] p-3 dark:border-slate-700 dark:bg-slate-800/60">
                      <p className="text-xs font-medium text-[#777486] dark:text-slate-300">
                        Manual entry secret
                      </p>
                      <code
                        data-testid="mfa-secret"
                        className="block break-all font-mono text-sm font-semibold text-[#252238] dark:text-white"
                      >
                        {secret}
                      </code>
                    </div>
                  ) : null}

                  <form onSubmit={handleMfaSubmit} className="space-y-4" noValidate>
                    <div className="space-y-2">
                      <Label htmlFor={codeId}>6-digit authentication code</Label>
                      <Input
                        id={codeId}
                        name="code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="000000"
                        value={code}
                        onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                        disabled={submitting}
                        className="font-mono tracking-widest"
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
                      disabled={submitting}
                      className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
                    >
                      {submitting ? 'Verifying…' : 'Verify and continue'}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void resetToCredentials(null)}
                      disabled={submitting}
                      className="w-full"
                    >
                      Cancel and sign out
                    </Button>
                  </form>
                </CardContent>
              </>
            ) : null}

            {step === 'verify' ? (
              <>
                <CardHeader className="space-y-1 pb-4">
                  <div className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B3FD6] dark:text-purple-300">
                    <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Two-factor verification</span>
                  </div>
                  <h2 className="text-lg font-bold text-[#252238] dark:text-white">
                    Enter verification code
                  </h2>
                  <CardDescription className="text-sm text-[#777486] dark:text-slate-300">
                    Open your authenticator app and enter the current 6-digit code.
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <form onSubmit={handleMfaSubmit} className="space-y-4" noValidate>
                    <div className="space-y-2">
                      <Label htmlFor={codeId}>6-digit authentication code</Label>
                      <Input
                        id={codeId}
                        name="code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="000000"
                        value={code}
                        onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                        disabled={submitting}
                        className="font-mono tracking-widest"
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
                      disabled={submitting}
                      className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
                    >
                      {submitting ? 'Verifying…' : 'Verify code'}
                    </Button>

                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void resetToCredentials(null)}
                      disabled={submitting}
                      className="w-full"
                    >
                      Cancel and sign out
                    </Button>
                  </form>
                </CardContent>
              </>
            ) : null}
          </Card>
        </div>
      </main>
    </div>
  );
}
