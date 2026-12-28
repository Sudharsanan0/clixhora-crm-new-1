import { Link, useNavigate } from 'react-router-dom';
import { Lock, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/lib/auth-context';

export interface PortalPlaceholderPageProps {
  portalTitle: string;
  groupHeading: string;
  pageTitle: string;
  loginPath: string;
  isLogout?: boolean;
}

export function PortalPlaceholderPage({
  portalTitle,
  groupHeading,
  pageTitle,
  loginPath,
  isLogout = false,
}: PortalPlaceholderPageProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut();
    navigate(loginPath, { replace: true });
  }

  return (
    <section aria-labelledby="portal-page-heading" className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#777486] dark:text-slate-300">
          {portalTitle} · {groupHeading}
        </p>
        <h1
          id="portal-page-heading"
          className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white"
        >
          {pageTitle}
        </h1>
      </div>

      <Card className="border-[#E9E5EF] bg-white dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5B85C]/50 bg-[#F5F1FA] px-2.5 py-1 text-xs font-medium text-[#252238] dark:border-[#E5B85C]/30 dark:bg-slate-800 dark:text-amber-200">
            <Lock className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
            <span>{isLogout ? 'Sign out' : 'Not connected yet'}</span>
          </div>
          <CardTitle className="pt-2 text-lg text-[#252238] dark:text-white">
            {isLogout
              ? 'Sign out of your workspace'
              : `${pageTitle} screen is not connected yet`}
          </CardTitle>
          <CardDescription className="text-[#777486] dark:text-slate-300">
            {isLogout
              ? 'Signing out ends your current session on this browser and returns you to the login page.'
              : 'Stage 1 delivers the static responsive navigation shell only. Feature modules connect in later stages.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          {isLogout ? (
            <Button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white transition-colors hover:bg-[#5831B8]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          ) : (
            <Link
              to={loginPath}
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white transition-colors hover:bg-[#5831B8]"
            >
              Back to login
            </Link>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
