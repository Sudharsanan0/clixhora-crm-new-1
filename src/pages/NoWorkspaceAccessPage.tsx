import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldOff } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/lib/auth-context';

export function NoWorkspaceAccessPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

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
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="space-y-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/20 dark:text-purple-200">
              <ShieldOff className="h-5 w-5" aria-hidden="true" />
            </span>
            <CardTitle className="text-2xl font-bold text-[#252238] dark:text-white">
              No workspace access
            </CardTitle>
            <CardDescription className="text-[#777486] dark:text-slate-300">
              Your account is signed in, but it does not have an active workspace membership in
              Yajamaan CRM. Contact your organization administrator to request an invitation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              onClick={handleLogout}
              className="w-full gap-2 bg-[#6B3FD6] text-white hover:bg-[#5831B8]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

