import { createContext, useContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export type PortalType = 'admin' | 'employee';

export interface WorkspaceMembership {
  id: string;
  name: string;
  status: string;
  portal_type: PortalType;
  role_key: string;
}

export interface PortalAccess {
  is_platform_user: boolean;
  organizations: WorkspaceMembership[];
}

export interface SignInResult {
  error: string | null;
  access: PortalAccess | null;
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  portalAccess: PortalAccess | null;
  loading: boolean;
  accessLoading: boolean;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<void>;
  refreshPortalAccess: () => Promise<PortalAccess | null>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const GENERIC_LOGIN_ERROR = 'Email or password is incorrect.';
export const FORGOT_PASSWORD_MESSAGE = "If an account exists, we've sent a reset link.";
export const SIGNUP_CHECK_EMAIL_MESSAGE = 'Check your email to confirm your account';

function matchesPathBoundary(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function resolvePostLoginDestination(access: PortalAccess | null): string {
  const orgs = access?.organizations ?? [];
  if (orgs.length === 0) {
    return '/no-workspace-access';
  }
  if (orgs.length > 1) {
    return '/choose-workspace';
  }
  return orgs[0].portal_type === 'admin' ? '/organization' : '/employee';
}

export function canAccessPath(access: PortalAccess | null, pathname: string): boolean {
  const orgs = access?.organizations ?? [];
  if (matchesPathBoundary(pathname, '/organization')) {
    return orgs.some((org) => org.portal_type === 'admin');
  }
  if (matchesPathBoundary(pathname, '/employee')) {
    return orgs.some((org) => org.portal_type === 'employee');
  }
  return false;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

