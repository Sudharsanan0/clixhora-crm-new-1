import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Info, Shield } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface LoginPageProps {
  portalTitle: string;
  subtitle: string;
  badgeText: string;
  emailPlaceholder: string;
  noticeTitle: string;
  noticeBody: string;
  previewPortalPath: string;
  previewPortalLabel: string;
  mobileFirst?: boolean;
  forgotPasswordPath?: string;
  startTrialPath?: string;
}

export function LoginPage({
  portalTitle,
  subtitle,
  badgeText,
  emailPlaceholder,
  noticeTitle,
  noticeBody,
  previewPortalPath,
  previewPortalLabel,
  mobileFirst = false,
  forgotPasswordPath,
  startTrialPath,
}: LoginPageProps) {
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNotConnectedNotice, setShowNotConnectedNotice] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowNotConnectedNotice(true);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
          >
            <BrandLogo className="h-10 w-auto object-contain sm:h-12" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Stage 1 Static UI
            </span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md space-y-4">
          <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardHeader className="space-y-2">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#6B3FD6] px-3 py-1 text-xs font-medium text-white">
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{badgeText}</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-slate-50">
                {portalTitle}
              </h1>
              <CardDescription className="text-slate-600 dark:text-slate-300">{subtitle}</CardDescription>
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
                    placeholder={emailPlaceholder}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={mobileFirst ? 'h-12 text-base' : undefined}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={passwordId}>Password</Label>
                    {forgotPasswordPath ? (
                      <Link
                        to={forgotPasswordPath}
                        className="text-xs font-medium text-[#6B3FD6] hover:text-[#5831B8] hover:underline dark:text-purple-300 dark:hover:text-purple-200"
                      >
                        Forgot password?
                      </Link>
                    ) : null}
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
                      className={mobileFirst ? 'h-12 pr-11 text-base' : 'pr-11'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center rounded-r-md text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:text-slate-300 dark:hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  size={mobileFirst ? 'lg' : 'default'}
                  className="w-full bg-[#6B3FD6] text-white hover:bg-[#5831B8]"
                >
                  Sign in (Not connected yet)
                </Button>

                {startTrialPath ? (
                  <p className="text-center text-sm text-slate-600 dark:text-slate-200">
                    New to Clixhora?{' '}
                    <Link
                      to={startTrialPath}
                      className="font-medium text-[#6B3FD6] hover:text-[#5831B8] hover:underline dark:text-purple-300 dark:hover:text-purple-200"
                    >
                      Start free trial
                    </Link>
                  </p>
                ) : null}

                <p className="text-center text-xs text-slate-600 dark:text-slate-200">
                  Authentication is not connected yet — Supabase login and role checks arrive in
                  Stage 3.
                </p>

                {showNotConnectedNotice ? (
                  <div
                    role="status"
                    className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"
                  >
                    <p className="font-medium">Sign in is not connected yet (Stage 3).</p>
                    <p className="mt-1 text-xs text-amber-900">
                      This Stage 1 screen verifies the UI layout only. Use the Stage 1 layout
                      preview link below to inspect the portal navigation.
                    </p>
                  </div>
                ) : null}
              </form>
            </CardContent>

            <CardFooter className="flex flex-col items-stretch gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-300" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{noticeTitle}</p>
                  <p className="mt-0.5 leading-relaxed text-slate-600 dark:text-slate-200">{noticeBody}</p>
                </div>
              </div>

              <Link
                to={previewPortalPath}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <span>{previewPortalLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardFooter>
          </Card>

          {/* TODO(Stage 3): Remove the footer link to Super Admin Login from the organization and employee login pages. */}
          <nav
            aria-label="Other portal logins"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-200"
          >
            <Link to="/super-admin/login" className="hover:text-slate-950 hover:underline dark:hover:text-white">
              Super Admin Login
            </Link>
            <Link to="/organization/login" className="hover:text-slate-950 hover:underline dark:hover:text-white">
              Organization Login
            </Link>
            <Link to="/employee/login" className="hover:text-slate-950 hover:underline dark:hover:text-white">
              Employee Login
            </Link>
          </nav>
        </div>
      </main>
    </div>
  );
}
