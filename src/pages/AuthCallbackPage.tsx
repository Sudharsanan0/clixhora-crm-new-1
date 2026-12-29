import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { resolvePostLoginDestination, useAuth } from '@/lib/auth-context';
import { parseAuthUrlError } from '@/lib/auth-url';
import { supabase } from '@/lib/supabase';

// Module-level deduplication map prevents double RPC calls across React StrictMode
// double-mounts or rapid re-renders within the same tab.
const inFlightOrgCreation = new Map<string, Promise<string>>();

const ORG_LOCK_STALE_MS = 60_000;
const LOCK_POLL_MAX_ATTEMPTS = 5;
const LOCK_POLL_INTERVAL_MS = 2_000;
const WAITING_FOR_WORKSPACE_MESSAGE = 'Still setting up your workspace… please wait';
const POLL_EXHAUSTED_MESSAGE = 'Still setting up. Tap Refresh in a moment.';

interface OrgLockRecord {
  state: 'creating' | 'done';
  at: number;
}

function getPendingOrgStorageKey(userId: string): string {
  return `yajamaan-org-provision:${userId}`;
}

function readOrgLock(raw: string | null): OrgLockRecord | null {
  if (!raw) return null;
  if (raw === 'done') {
    return { state: 'done', at: 0 };
  }
  try {
    const parsed = JSON.parse(raw) as { state?: unknown; at?: unknown };
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed.state === 'creating' || parsed.state === 'done') &&
      typeof parsed.at === 'number' &&
      Number.isFinite(parsed.at)
    ) {
      return { state: parsed.state, at: parsed.at };
    }
  } catch {
    // Malformed or legacy un-timestamped lock value; treat as stale.
  }
  return null;
}

function isFreshCreatingLock(lock: OrgLockRecord | null): boolean {
  return lock?.state === 'creating' && Date.now() - lock.at <= ORG_LOCK_STALE_MS;
}

function writeOrgLock(lockKey: string, state: 'creating' | 'done'): void {
  try {
    window.localStorage.setItem(
      lockKey,
      JSON.stringify({ state, at: Date.now() } satisfies OrgLockRecord),
    );
  } catch {
    // Ignore storage failures (e.g. private browsing); DB advisory lock also protects.
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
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
      const lock = readOrgLock(window.localStorage.getItem(lockKey));
      if (lock?.state === 'done') {
        return 'already_done';
      }
      if (isFreshCreatingLock(lock)) {
        return 'in_progress';
      }
      writeOrgLock(lockKey, 'creating');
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

      writeOrgLock(lockKey, 'done');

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
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const urlError = useMemo(
    () => parseAuthUrlError(location.search, location.hash),
    [location.hash, location.search],
  );

  const [statusMessage, setStatusMessage] = useState('Finishing your sign-in…');
  const [showRefresh, setShowRefresh] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    urlError ? 'This confirmation link is invalid or has expired. Please sign in or request a new link.' : null,
  );

  const displayedError =
    errorMessage ??
    (!urlError && !loading && !session
      ? 'This confirmation link is invalid or has expired. Please sign in or try signing up again.'
      : null);

  useEffect(() => {
    if (urlError || loading || !session || handledRef.current) {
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

        if (outcome === 'in_progress') {
          setStatusMessage(WAITING_FOR_WORKSPACE_MESSAGE);
          setShowRefresh(false);
          for (let attempt = 0; attempt < LOCK_POLL_MAX_ATTEMPTS; attempt += 1) {
            await delay(LOCK_POLL_INTERVAL_MS);
            if (!active) return;

            const polled = await refreshPortalAccess();
            if (!active) return;
            if ((polled?.organizations ?? []).length > 0) {
              navigate(resolvePostLoginDestination(polled), { replace: true });
              return;
            }
          }
          setStatusMessage(POLL_EXHAUSTED_MESSAGE);
          setShowRefresh(true);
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

  async function handleRefresh() {
    if (!session || isRefreshing) {
      return;
    }

    setIsRefreshing(true);
    try {
      const refreshed = await refreshPortalAccess();
      if (!mountedRef.current) return;

      if ((refreshed?.organizations ?? []).length > 0) {
        navigate(resolvePostLoginDestination(refreshed), { replace: true });
        return;
      }

      let hasFreshLock = false;
      try {
        const lock = readOrgLock(
          window.localStorage.getItem(getPendingOrgStorageKey(session.user.id)),
        );
        hasFreshLock = isFreshCreatingLock(lock);
      } catch {
        // Keep user on the waiting screen if storage cannot be read.
        hasFreshLock = true;
      }

      if (!hasFreshLock) {
        navigate('/no-workspace-access', { replace: true });
        return;
      }

      setStatusMessage(POLL_EXHAUSTED_MESSAGE);
    } finally {
      if (mountedRef.current) {
        setIsRefreshing(false);
      }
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

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {displayedError ? (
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
                  {displayedError}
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
              <CardContent className="space-y-4">
                <p role="status" aria-live="polite" className="text-sm text-[#777486] dark:text-slate-300">
                  {statusMessage}
                </p>
                {showRefresh && (
                  <Button
                    type="button"
                    onClick={() => void handleRefresh()}
                    disabled={isRefreshing}
                    className="w-full"
                  >
                    {isRefreshing ? 'Refreshing…' : 'Refresh'}
                  </Button>
                )}
              </CardContent>
            </>
          )}
        </Card>
      </main>
    </div>
  );
}
