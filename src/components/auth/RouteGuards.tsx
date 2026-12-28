import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, type PortalType } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

// Guards are UX only; is_platform_admin() + RLS is the real security.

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

export interface RequireSuperAdminProps {
  children: ReactNode;
}

// Guards are UX only; is_platform_admin() + RLS is the real security.
export function RequireSuperAdmin({ children }: RequireSuperAdminProps) {
  const { session, portalAccess, loading, accessLoading } = useAuth();
  const location = useLocation();
  const isPlatformUser = portalAccess?.is_platform_user === true;
  const tokenKey = session?.access_token ?? null;

  const [aalState, setAalState] = useState<{ tokenKey: string; isAal2: boolean } | null>(null);

  useEffect(() => {
    if (!tokenKey || !isPlatformUser) {
      return;
    }

    let active = true;

    async function checkAal() {
      try {
        const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!active) return;
        setAalState({
          tokenKey: tokenKey!,
          isAal2: !error && data?.currentLevel === 'aal2',
        });
      } catch {
        if (!active) return;
        setAalState({
          tokenKey: tokenKey!,
          isAal2: false,
        });
      }
    }

    void checkAal();

    return () => {
      active = false;
    };
  }, [isPlatformUser, tokenKey]);

  if (loading || (session && accessLoading)) {
    return <AuthLoadingScreen />;
  }

  if (!session || !isPlatformUser) {
    return <Navigate to="/super-admin/login" state={{ from: location }} replace />;
  }

  if (!aalState || aalState.tokenKey !== tokenKey) {
    return <AuthLoadingScreen />;
  }

  if (!aalState.isAal2) {
    return <Navigate to="/super-admin/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}
