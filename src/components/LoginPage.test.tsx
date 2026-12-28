import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import {
  FORGOT_PASSWORD_MESSAGE,
  GENERIC_LOGIN_ERROR,
  type PortalAccess,
} from '@/lib/auth-context';

const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockRpc = vi.fn();
const mockResetPasswordForEmail = vi.fn();
const mockUpdateUser = vi.fn();
const mockUnsubscribe = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
      resetPasswordForEmail: (...args: unknown[]) => mockResetPasswordForEmail(...args),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    },
    rpc: (...args: unknown[]) => mockRpc(...args),
  },
}));

const fakeSession = {
  access_token: 'test-token',
  refresh_token: 'test-refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'user-1',
    email: 'user@example.com',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
  },
} as unknown as Session;

const adminAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    { id: 'org-1', name: 'Acme Realty', status: 'active', portal_type: 'admin', role_key: 'owner' },
  ],
};

const employeeAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    {
      id: 'org-1',
      name: 'Acme Realty',
      status: 'active',
      portal_type: 'employee',
      role_key: 'sales_executive',
    },
  ],
};

const multiAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    { id: 'org-1', name: 'Acme Realty', status: 'active', portal_type: 'admin', role_key: 'owner' },
    {
      id: 'org-2',
      name: 'Bright Homes',
      status: 'active',
      portal_type: 'employee',
      role_key: 'sales_executive',
    },
  ],
};

const emptyAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: mockUnsubscribe } },
  });
  mockSignOut.mockResolvedValue({ error: null });
  mockRpc.mockResolvedValue({ data: emptyAccess, error: null });
  mockResetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
  mockUpdateUser.mockResolvedValue({ data: { user: fakeSession.user }, error: null });
});

describe('Stage 3B-1 Auth frontend login & routing', () => {
  it('renders a single email + password form with no workspace tiles or Super Admin references, and toggles password visibility', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: /workspace selection/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/super admin/i)).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/super-admin/login"]')).not.toBeInTheDocument();

    expect(screen.getByLabelText(/work email/i)).toHaveAttribute('type', 'email');
    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');

    expect(screen.getByRole('link', { name: /forgot password\?/i })).toHaveAttribute(
      'href',
      '/forgot-password',
    );
  });

  it('shows one generic error on failed login and disables submit while submitting', async () => {
    let resolveSignIn!: (value: unknown) => void;
    mockSignInWithPassword.mockReturnValue(
      new Promise((resolve) => {
        resolveSignIn = resolve;
      }),
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'nobody@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'wrongpassword');

    const submitButton = screen.getByRole('button', { name: /sign in/i });
    await user.click(submitButton);
    expect(submitButton).toBeDisabled();

    resolveSignIn({
      data: { session: null, user: null },
      error: { message: 'Invalid login credentials' },
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC_LOGIN_ERROR);
    expect(submitButton).not.toBeDisabled();
  });

  it.each([
    ['one admin workspace', adminAccess, 'Organization Admin sidebar'],
    ['one employee workspace', employeeAccess, 'Employee Portal sidebar'],
  ])('routes after login for %s', async (_label, access, expectedLabel) => {
    mockSignInWithPassword.mockResolvedValue({
      data: { session: fakeSession, user: fakeSession.user },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: access, error: null });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'correct-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByLabelText(expectedLabel, {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it('routes to Choose workspace when my_portal_access returns multiple organizations', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { session: fakeSession, user: fakeSession.user },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: multiAccess, error: null });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'correct-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /choose workspace/i })).toBeInTheDocument();
    expect(screen.getByText('Acme Realty')).toBeInTheDocument();
    expect(screen.getByText('Bright Homes')).toBeInTheDocument();
  });

  it('routes to No workspace access when my_portal_access returns none, and Logout calls signOut', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: { session: fakeSession, user: fakeSession.user },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: emptyAccess, error: null });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'correct-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /no workspace access/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /logout/i }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it.each(['/organization', '/employee'])(
    'redirects unauthenticated visitor on %s to /login',
    async (protectedPath) => {
      render(
        <MemoryRouter initialEntries={[protectedPath]}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    },
  );

  it('redirects admin away from /employee to /organization, and employee away from /organization to /employee', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockRpc.mockResolvedValue({ data: adminAccess, error: null });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/employee']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
    unmount();

    mockRpc.mockResolvedValue({ data: employeeAccess, error: null });
    render(
      <MemoryRouter initialEntries={['/organization']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(await screen.findByLabelText('Employee Portal sidebar')).toBeInTheDocument();
  });

  it('redirects authenticated user with zero workspaces to /no-workspace-access', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockRpc.mockResolvedValue({ data: emptyAccess, error: null });

    render(
      <MemoryRouter initialEntries={['/organization']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    expect(await screen.findByRole('heading', { name: /no workspace access/i })).toBeInTheDocument();
  });

  it('redirects logged-out /super-admin to /super-admin/login', async () => {
    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
  });

  it('shows the same forgot-password message whether resetPasswordForEmail succeeds or fails', async () => {
    const user = userEvent.setup();

    const { unmount } = render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: /forgot password/i });
    await user.type(screen.getByLabelText(/work email/i), 'exists@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(FORGOT_PASSWORD_MESSAGE);
    expect(mockResetPasswordForEmail).toHaveBeenCalledWith('exists@example.com', {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    unmount();

    mockResetPasswordForEmail.mockResolvedValue({
      data: null,
      error: { message: 'User not found' },
    });
    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <AppRoutes />
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: /forgot password/i });
    await user.type(screen.getByLabelText(/work email/i), 'missing@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(FORGOT_PASSWORD_MESSAGE);
  });

  it('validates reset password (min 8 chars + confirm match), calls updateUser, and redirects to /login', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/reset-password']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /set a new password/i });
    await user.type(screen.getByLabelText(/^new password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm new password/i), 'short');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);
    expect(mockUpdateUser).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/^new password$/i));
    await user.clear(screen.getByLabelText(/confirm new password/i));
    await user.type(screen.getByLabelText(/^new password$/i), 'longpassword1');
    await user.type(screen.getByLabelText(/confirm new password/i), 'longpassword2');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/do not match/i);
    expect(mockUpdateUser).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText(/confirm new password/i));
    await user.type(screen.getByLabelText(/confirm new password/i), 'longpassword1');
    await user.click(screen.getByRole('button', { name: /update password/i }));
    await waitFor(() =>
      expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'longpassword1' }),
    );
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it.each(['/organization/login', '/employee/login'])(
    'redirects legacy %s to /login',
    async (legacyPath) => {
      render(
        <MemoryRouter initialEntries={[legacyPath]}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    },
  );

  it('still renders /super-admin/login when visited directly', async () => {
    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /super admin login/i })).not.toBeInTheDocument();
  });
});
