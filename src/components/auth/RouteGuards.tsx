import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth, type PortalType } from '@/lib/auth-context';

// Note: Client-side route guards are for UX only.
// Supabase Row Level Security (RLS) policies are the real security boundary.

function AuthLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#FAF9FC] text-sm font-medium text-[#777486] dark:bg-slate-950 dark:text-slate-300"
    >
      Loading Yajamaan CRM…
    </div>
  );
}

export interface RequireSessionProps {
  children: ReactNode;
}

export function RequireSession({ children }: RequireSessionProps) {
  const { session, loading, accessLoading } = useAuth();
  const location = useLocation();

  if (loading || (session && accessLoading)) {
    return <AuthLoadingScreen />;
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

export interface RequirePortalAccessProps {
  requiredPortal: PortalType;
  children: ReactNode;
}

export function RequirePortalAccess({ requiredPortal, children }: RequirePortalAccessProps) {
  const { session, portalAccess, loading, accessLoading } = useAuth();
  const location = useLocation();

  if (loading || (session && accessLoading)) {
    return <AuthLoadingScreen />;
  }

  if (!session) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const orgs = portalAccess?.organizations ?? [];
  if (orgs.length === 0) {
    return <Navigate to="/no-workspace-access" replace />;
  }

  const hasRequiredPortal = orgs.some((org) => org.portal_type === requiredPortal);
  if (!hasRequiredPortal) {
    const fallbackPortal: PortalType = orgs[0].portal_type;
    const redirectPath = fallbackPortal === 'admin' ? '/organization' : '/employee';
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
}

export function SuperAdminComingSoonPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9FC] text-[#252238] dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-[#E9E5EF] bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            aria-label="Yajamaan CRM home"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
          >
            <BrandLogo className="h-10 w-auto object-contain sm:h-12" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="space-y-2">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5B85C]/50 bg-[#F5F1FA] px-2.5 py-1 text-xs font-medium text-[#252238] dark:border-[#E5B85C]/30 dark:bg-slate-800 dark:text-amber-200">
              <ShieldAlert className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
              <span>Access restricted</span>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
              Coming in 3B-3
            </CardTitle>
            <CardDescription className="text-[#777486] dark:text-slate-300">
              Platform administration is not enabled yet. This area is locked until Stage 3B-3.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to="/login"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white transition-colors hover:bg-[#5831B8]"
            >
              Back to login
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

