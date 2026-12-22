import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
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

  const fetchPortalAccess = useCallback(async (): Promise<PortalAccess | null> => {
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
          await fetchPortalAccess();
        } else {
          setPortalAccess(null);
        }
      } catch {
        if (!active) return;
        setSession(null);
        setPortalAccess(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      if (nextSession) {
        void fetchPortalAccess();
      } else {
        setPortalAccess(null);
      }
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
        const access = await fetchPortalAccess();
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
      setSession(null);
      setPortalAccess(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      portalAccess,
      loading,
      accessLoading,
      signIn,
      signOut,
      refreshPortalAccess: fetchPortalAccess,
    }),
    [session, portalAccess, loading, accessLoading, signIn, signOut, fetchPortalAccess],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

