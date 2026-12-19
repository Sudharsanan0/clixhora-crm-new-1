import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Info,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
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

export type WorkspaceRole = 'organization' | 'employee' | 'super-admin';

interface WorkspaceOption {
  id: WorkspaceRole;
  label: string;
  selectorDescription: string;
  formHeading: string;
  formDescription: string;
  emailPlaceholder: string;
  previewPath: string;
  previewLabel: string;
  internalOnly?: boolean;
  icon: typeof Building2;
}

const WORKSPACE_OPTIONS: WorkspaceOption[] = [
  {
    id: 'organization',
    label: 'Organization Admin',
    selectorDescription: 'Business owners and managers.',
    formHeading: 'Organization Admin',
    formDescription: 'Manage your leads, clients, marketing and business operations.',
    emailPlaceholder: 'name@company.com',
    previewPath: '/organization',
    previewLabel: 'Preview Workspace (Organization Admin)',
    icon: Building2,
  },
  {
    id: 'employee',
    label: 'Employee Portal',
    selectorDescription: 'Sales and operations staff.',
    formHeading: 'Employee Portal',
    formDescription: 'Access your assigned leads, follow-ups, tasks and appointments.',
    emailPlaceholder: 'team@company.com',
    previewPath: '/employee',
    previewLabel: 'Preview Workspace (Employee Portal)',
    icon: Users,
  },
  {
    id: 'super-admin',
    label: 'Super Admin',
    selectorDescription: 'Internal platform administration.',
    formHeading: 'Super Admin',
    formDescription: 'Restricted access for internal platform administration.',
    emailPlaceholder: 'admin@yajamaan.internal',
    previewPath: '/super-admin',
    previewLabel: 'Preview Workspace (Super Admin)',
    internalOnly: true,
    icon: ShieldCheck,
  },
];

export function UnifiedLoginPage() {
  const emailId = useId();
  const passwordId = useId();
  const [selectedWorkspace, setSelectedWorkspace] = useState<WorkspaceRole>('organization');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNotConnectedNotice, setShowNotConnectedNotice] = useState(false);

  const activeWorkspace =
    WORKSPACE_OPTIONS.find((option) => option.id === selectedWorkspace) ?? WORKSPACE_OPTIONS[0];

  function handleWorkspaceSelect(role: WorkspaceRole) {
    setSelectedWorkspace(role);
    setShowNotConnectedNotice(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowNotConnectedNotice(true);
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
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5B85C]/50 bg-[#F5F1FA] px-3 py-1 text-xs font-semibold text-[#6B3FD6] dark:border-[#E5B85C]/30 dark:bg-[#6B3FD6]/20 dark:text-purple-200">
              <Wrench className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
              <span>Development Mode</span>
            </span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <div className="w-full max-w-2xl space-y-6">
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-[#252238] dark:text-white sm:text-4xl">
              Welcome back
            </h1>
            <p className="mt-2 text-sm text-[#777486] dark:text-slate-300 sm:text-base">
              Sign in to your Yajamaan workspace.
            </p>
          </div>

          <Card className="border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <CardHeader className="space-y-4 pb-4">
              <div>
                <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#777486] dark:text-slate-400">
                  Select Workspace
                </p>
                <div
                  role="radiogroup"
                  aria-label="Workspace selection"
                  className="grid gap-2.5 sm:grid-cols-3"
                >
                  {WORKSPACE_OPTIONS.map((option) => {
                    const isSelected = option.id === selectedWorkspace;
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleWorkspaceSelect(option.id)}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6] ${isSelected
                            ? 'border-[#6B3FD6] bg-[#F5F1FA] ring-2 ring-[#6B3FD6]/20 dark:border-purple-400 dark:bg-[#6B3FD6]/20 dark:ring-purple-400/20'
                            : 'border-[#E9E5EF] bg-white hover:border-[#6B3FD6]/40 hover:bg-[#FAF9FC] dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700 dark:hover:bg-slate-800/70'
                          }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${isSelected
                                ? 'bg-[#6B3FD6] text-white'
                                : 'bg-[#F5F1FA] text-[#777486] dark:bg-slate-800 dark:text-slate-300'
                              }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          {option.internalOnly ? (
                            <span className="rounded-full border border-[#E5B85C]/60 bg-[#F5F1FA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#252238] dark:border-[#E5B85C]/40 dark:bg-amber-950/70 dark:text-amber-200">
                              Internal
                            </span>
                          ) : null}
                        </div>
                        <span
                          className={`mt-2.5 text-sm font-semibold ${isSelected
                              ? 'text-[#6B3FD6] dark:text-white'
                              : 'text-[#252238] dark:text-slate-100'
                            }`}
                        >
                          {option.label}
                        </span>
                        <span className="mt-1 text-xs leading-snug text-[#777486] dark:text-slate-300">
                          {option.selectorDescription}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[#E9E5EF] pt-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#252238] dark:text-white">
                    {activeWorkspace.formHeading}
                  </h2>
                  {activeWorkspace.internalOnly ? (
                    <span className="rounded-full border border-[#E5B85C]/60 bg-[#F5F1FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#252238] dark:border-[#E5B85C]/40 dark:bg-amber-950/70 dark:text-amber-200">
                      Internal Only
                    </span>
                  ) : null}
                </div>
                <CardDescription className="mt-1 text-sm text-[#777486] dark:text-slate-300">
                  {activeWorkspace.formDescription}
                </CardDescription>
              </div>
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
                    placeholder={activeWorkspace.emailPlaceholder}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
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

                <Button
                  type="submit"
                  className="h-11 w-full bg-[#6B3FD6] text-sm font-semibold text-white hover:bg-[#5831B8]"
                >
                  Continue to Workspace
                </Button>

                {showNotConnectedNotice ? (
                  <div
                    role="status"
                    className="rounded-lg border border-[#E5B85C]/60 bg-[#F5F1FA] p-3 text-sm text-[#252238] dark:border-[#E5B85C]/40 dark:bg-amber-950/50 dark:text-amber-100"
                  >
                    <p className="font-semibold">
                      Authentication is not connected yet (Development Mode).
                    </p>
                    <p className="mt-1 text-xs text-[#777486] dark:text-amber-200">
                      Production login and role verification are not active yet. Use the
                      development-only Preview Workspace button below to inspect the{' '}
                      {activeWorkspace.label} layout.
                    </p>
                  </div>
                ) : null}
              </form>
            </CardContent>

            <CardFooter className="flex flex-col items-stretch gap-3 border-t border-[#E9E5EF] pt-4 dark:border-slate-800">
              <div className="flex items-start gap-2.5 rounded-lg bg-[#F5F1FA] p-3 text-xs text-[#252238] dark:bg-[#6B3FD6]/15 dark:text-slate-200">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[#252238] dark:text-white">
                    Development Mode — Authentication not connected yet
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#777486] dark:text-slate-300">
                    This unified login screen is for development only. No credentials are stored or
                    verified. Use Preview Workspace below to inspect the selected portal shell.
                  </p>
                </div>
              </div>

              <Link
                to={activeWorkspace.previewPath}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#6B3FD6]/30 bg-white px-4 text-sm font-semibold text-[#6B3FD6] transition-colors hover:bg-[#F5F1FA] hover:text-[#5831B8] dark:border-purple-400/30 dark:bg-slate-900 dark:text-purple-300 dark:hover:bg-[#6B3FD6]/20 dark:hover:text-white"
              >
                <span>{activeWorkspace.previewLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </CardFooter>
          </Card>
        </div>
      </main>
    </div>
  );
}

