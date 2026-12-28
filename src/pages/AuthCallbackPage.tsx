import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { resolvePostLoginDestination, useAuth } from '@/lib/auth-context';
import { parseAuthUrlError } from '@/lib/auth-url';
import { supabase } from '@/lib/supabase';

// Module-level deduplication map prevents double RPC calls across React StrictMode
// double-mounts or rapid re-renders within the same tab.
const inFlightOrgCreation = new Map<string, Promise<string>>();

function getPendingOrgStorageKey(userId: string): string {
  return `yajamaan-org-provision:${userId}`;
}

async function provisionOrganizationOnce(
  userId: string,
  pendingOrgName: string,
): Promise<string> {
  const existing = inFlightOrgCreation.get(userId);
  if (existing) {
    return existing;
  }

  const task = (async (): Promise<string> => {
    const lockKey = getPendingOrgStorageKey(userId);
    try {
      const state = window.localStorage.getItem(lockKey);
      if (state === 'done') {
        return 'already_done';
      }
      if (state === 'creating') {
        return 'in_progress';
      }
      window.localStorage.setItem(lockKey, 'creating');
    } catch {
      // Ignore storage failures (e.g. private browsing); DB advisory lock also protects.
    }

    try {
      const { error: createError } = await (
        supabase.rpc as unknown as (
          fn: string,
          args: { p_name: string },
        ) => Promise<{ data: unknown; error: { message?: string } | null }>
      )('create_organization_with_owner', {
        p_name: pendingOrgName,
      });

      if (createError) {
        const msg = createError.message?.toLowerCase() ?? '';
        if (!msg.includes('already owns')) {
          try {
            window.localStorage.removeItem(lockKey);
          } catch {
            // ignore
          }
          return 'error';
        }
      }

      try {
        await supabase.auth.updateUser({ data: { pending_org_name: null } });
      } catch {
        // Non-fatal; membership check on subsequent visits prevents duplicate orgs.
      }

      try {
        window.localStorage.setItem(lockKey, 'done');
      } catch {
        // ignore
      }

      return 'created';
    } catch {
      try {
        window.localStorage.removeItem(lockKey);
      } catch {
        // ignore
      }
      return 'error';
    }
  })();

  inFlightOrgCreation.set(userId, task);
  try {
    return await task;
  } finally {
    inFlightOrgCreation.delete(userId);
  }
}

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session, loading, refreshPortalAccess } = useAuth();
  const handledRef = useRef(false);

  const urlError = useMemo(
    () => parseAuthUrlError(location.search, location.hash),
    [location.hash, location.search],
  );

  const [statusMessage, setStatusMessage] = useState('Finishing your sign-in…');
  const [errorMessage, setErrorMessage] = useState<string | null>(
    urlError ? 'This confirmation link is invalid or has expired. Please sign in or request a new link.' : null,
  );

  useEffect(() => {
    if (urlError || loading || handledRef.current) {
      return;
    }

    if (!session) {
      setErrorMessage(
        'This confirmation link is invalid or has expired. Please sign in or try signing up again.',
      );
      return;
    }

    handledRef.current = true;
    let active = true;

    async function completeCallback(activeSession: NonNullable<typeof session>) {
      const user = activeSession.user;
      const access = await refreshPortalAccess();
      if (!active) return;

      const existingOrgs = access?.organizations ?? [];
      const rawPendingName = user.user_metadata?.pending_org_name;
      const pendingOrgName =
        typeof rawPendingName === 'string' ? rawPendingName.trim() : '';

      if (existingOrgs.length > 0) {
        if (pendingOrgName) {
          try {
            await supabase.auth.updateUser({ data: { pending_org_name: null } });
          } catch {
            // Non-fatal cleanup.
          }
        }
        if (!active) return;
        navigate(resolvePostLoginDestination(access), { replace: true });
        return;
      }

      if (pendingOrgName) {
        setStatusMessage('Creating your workspace…');
        const outcome = await provisionOrganizationOnce(user.id, pendingOrgName);
        if (!active) return;

        if (outcome === 'error') {
          setErrorMessage(
            'We confirmed your account, but could not finish creating your workspace. Please sign in and try again.',
          );
          return;
        }

        const refreshed = await refreshPortalAccess();
        if (!active) return;
        if ((refreshed?.organizations ?? []).length > 0) {
          navigate('/organization', { replace: true });
          return;
        }
        navigate('/no-workspace-access', { replace: true });
        return;
      }

      navigate('/no-workspace-access', { replace: true });
    }

    void completeCallback(session);

    return () => {
      active = false;
    };
  }, [loading, navigate, refreshPortalAccess, session, urlError]);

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
          {errorMessage ? (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
                  Link expired or invalid
                </CardTitle>
                <CardDescription className="text-[#777486] dark:text-slate-300">
                  We could not complete verification with this link.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                >
                  {errorMessage}
                </p>
                <Link
                  to="/login"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white hover:bg-[#5831B8]"
                >
                  Go to login
                </Link>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
                  Setting up your workspace
                </CardTitle>
                <CardDescription className="text-[#777486] dark:text-slate-300">
                  Please wait a moment while we verify your account.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p role="status" aria-live="polite" className="text-sm text-[#777486] dark:text-slate-300">
                  {statusMessage}
                </p>
              </CardContent>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
