import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import {
  AuthContext,
  GENERIC_LOGIN_ERROR,
  type AuthContextValue,
  type PortalAccess,
  type SignInResult,
} from '@/lib/auth-context';

function normalizePortalAccess(data: unknown): PortalAccess {
  if (!data || typeof data !== 'object') {
    return { is_platform_user: false, organizations: [] };
  }
  const raw = data as Record<string, unknown>;
  const organizations = Array.isArray(raw.organizations)
    ? raw.organizations.filter(
        (item): item is PortalAccess['organizations'][number] =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Record<string, unknown>).id === 'string' &&
          typeof (item as Record<string, unknown>).name === 'string' &&
          typeof (item as Record<string, unknown>).status === 'string' &&
          ((item as Record<string, unknown>).portal_type === 'admin' ||
            (item as Record<string, unknown>).portal_type === 'employee') &&
          typeof (item as Record<string, unknown>).role_key === 'string',
      )
    : [];

  return {
    is_platform_user: raw.is_platform_user === true,
    organizations,
  };
}

export interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [portalAccess, setPortalAccess] = useState<PortalAccess | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessLoading, setAccessLoading] = useState(false);
  const fetchedForUserIdRef = useRef<string | null>(null);
  const initCompletedRef = useRef(false);

  const fetchPortalAccess = useCallback(async (userId?: string | null): Promise<PortalAccess | null> => {
    if (userId) {
      fetchedForUserIdRef.current = userId;
    }
    setAccessLoading(true);
    try {
      const { data, error } = await supabase.rpc('my_portal_access');
      if (error) {
        setPortalAccess({ is_platform_user: false, organizations: [] });
        return null;
      }
      const normalized = normalizePortalAccess(data);
      setPortalAccess(normalized);
      return normalized;
    } catch {
      setPortalAccess({ is_platform_user: false, organizations: [] });
      return null;
    } finally {
      setAccessLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        const initialSession = data.session ?? null;
        setSession(initialSession);
        if (initialSession) {
          await fetchPortalAccess(initialSession.user.id);
        } else {
          fetchedForUserIdRef.current = null;
          setPortalAccess(null);
        }
      } catch {
        if (!active) return;
        fetchedForUserIdRef.current = null;
        setSession(null);
        setPortalAccess(null);
      } finally {
        initCompletedRef.current = true;
        if (active) {
          setLoading(false);
        }
      }
    }

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      const next = nextSession ?? null;
      setSession(next);

      if (!next) {
        fetchedForUserIdRef.current = null;
        setPortalAccess(null);
        return;
      }

      // Skip INITIAL_SESSION (handled by init) and TOKEN_REFRESHED / duplicate SIGNED_IN
      // for a user whose portal access was already fetched on this session.
      if (event === 'INITIAL_SESSION' || !initCompletedRef.current) {
        return;
      }
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        return;
      }
      if (fetchedForUserIdRef.current === next.user.id) {
        return;
      }

      void fetchPortalAccess(next.user.id);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchPortalAccess]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error || !data.session) {
          return { error: GENERIC_LOGIN_ERROR, access: null };
        }
        setSession(data.session);
        const access = await fetchPortalAccess(data.session.user.id);
        return { error: null, access };
      } catch {
        return { error: GENERIC_LOGIN_ERROR, access: null };
      }
    },
    [fetchPortalAccess],
  );

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
    } finally {
      fetchedForUserIdRef.current = null;
      setSession(null);
      setPortalAccess(null);
    }
  }, []);

  const refreshPortalAccess = useCallback(async (): Promise<PortalAccess | null> => {
    return fetchPortalAccess(session?.user.id ?? fetchedForUserIdRef.current);
  }, [fetchPortalAccess, session?.user.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      portalAccess,
      loading,
      accessLoading,
      signIn,
      signOut,
      refreshPortalAccess,
    }),
    [session, portalAccess, loading, accessLoading, signIn, signOut, refreshPortalAccess],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

