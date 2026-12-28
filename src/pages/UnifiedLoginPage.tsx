import { useId, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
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
import {
  canAccessPath,
  GENERIC_LOGIN_ERROR,
  resolvePostLoginDestination,
  useAuth,
} from '@/lib/auth-context';

interface LocationState {
  from?: {
    pathname?: string;
    search?: string;
    hash?: string;
  };
}

export function UnifiedLoginPage() {
  const emailId = useId();
  const passwordId = useId();
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (!email.trim() || !password) {
      setError(GENERIC_LOGIN_ERROR);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const result = await signIn(email, password);
      if (result.error) {
        setError(GENERIC_LOGIN_ERROR);
        return;
      }

      const fromState = (location.state as LocationState | null)?.from;
      const fromPath = fromState?.pathname;
      if (fromPath && canAccessPath(result.access, fromPath)) {
        const target = `${fromPath}${fromState?.search ?? ''}${fromState?.hash ?? ''}`;
        navigate(target, { replace: true });
        return;
      }

      navigate(resolvePostLoginDestination(result.access), { replace: true });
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
            <h1 className="text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-[#777486] dark:text-slate-300 sm:text-base">
              Sign in to your Yajamaan CRM workspace.
            </p>
          </div>

          <Card className="border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardHeader className="space-y-1 pb-4">
              <h2 className="text-lg font-bold text-[#252238] dark:text-white">Sign in</h2>
              <CardDescription className="text-sm text-[#777486] dark:text-slate-300">
                Enter your work email and password. You will be routed to your assigned workspace
                automatically.
              </CardDescription>
            </CardHeader>

            <CardContent>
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

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={passwordId}>Password</Label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-[#6B3FD6] hover:text-[#5831B8] hover:underline dark:text-purple-300 dark:hover:text-purple-200"
                    >
                      Forgot password?
                    </Link>
                  </div>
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
                  {submitting ? 'Signing in…' : 'Sign in'}
                </Button>

                <p className="text-center text-xs text-[#777486] dark:text-slate-300">
                  New to Yajamaan CRM?{' '}
                  <Link
                    to="/signup"
                    className="font-medium text-[#6B3FD6] hover:text-[#5831B8] hover:underline dark:text-purple-300 dark:hover:text-purple-200"
                  >
                    Start free trial
                  </Link>
                </p>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
