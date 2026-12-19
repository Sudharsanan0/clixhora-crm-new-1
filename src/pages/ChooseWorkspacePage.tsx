import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, LogOut, Users } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/lib/auth-context';

export function ChooseWorkspacePage() {
  const { portalAccess, signOut } = useAuth();
  const navigate = useNavigate();
  const organizations = portalAccess?.organizations ?? [];

  if (organizations.length === 0) {
    return <Navigate to="/no-workspace-access" replace />;
  }

  async function handleLogout() {
    await signOut();
    navigate('/login', { replace: true });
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
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="gap-1.5"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-lg border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-[#252238] dark:text-white">
              Choose workspace
            </CardTitle>
            <CardDescription className="text-[#777486] dark:text-slate-300">
              Your account belongs to multiple Yajamaan CRM workspaces. Select one to continue.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {organizations.map((org) => {
              const targetPath = org.portal_type === 'admin' ? '/organization' : '/employee';
              const Icon = org.portal_type === 'admin' ? Building2 : Users;
              const portalLabel =
                org.portal_type === 'admin' ? 'Organization Admin' : 'Employee Portal';

              return (
                <Link
                  key={org.id}
                  to={targetPath}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E9E5EF] bg-[#FAF9FC] p-4 transition-colors hover:border-[#6B3FD6]/50 hover:bg-[#F5F1FA] dark:border-slate-800 dark:bg-slate-950 dark:hover:border-purple-400/50 dark:hover:bg-slate-800"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#6B3FD6] text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#252238] dark:text-white">
                        {org.name}
                      </p>
                      <p className="text-xs text-[#777486] dark:text-slate-300">
                        {portalLabel} · {org.role_key}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#6B3FD6] dark:text-purple-300" aria-hidden="true" />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

