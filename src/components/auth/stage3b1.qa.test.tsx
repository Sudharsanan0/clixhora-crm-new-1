import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import {
  canAccessPath,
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
  access_token: 'qa-token',
  refresh_token: 'qa-refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'qa-user-1',
    email: 'qa@example.com',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
  },
} as unknown as Session;

const adminAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    { id: 'org-1', name: 'QA Realty', status: 'active', portal_type: 'admin', role_key: 'owner' },
  ],
};

const employeeAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    {
      id: 'org-1',
      name: 'QA Realty',
      status: 'active',
      portal_type: 'employee',
      role_key: 'sales_executive',
    },
  ],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: mockUnsubscribe } },
  });
  mockSignOut.mockResolvedValue({ error: null });
  mockRpc.mockResolvedValue({ data: { is_platform_user: false, organizations: [] }, error: null });
  mockResetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
  mockUpdateUser.mockResolvedValue({ data: { user: fakeSession.user }, error: null });
});

describe('Stage 3B-1 Adversarial QA Security Tests', () => {
  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
  ])('ignores open redirect query param ?next=%s and stays on our site', async (maliciousNext) => {
    mockSignInWithPassword.mockResolvedValue({
      data: { session: fakeSession, user: fakeSession.user },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: adminAccess, error: null });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={[`/login?next=${encodeURIComponent(maliciousNext)}`]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'correct-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByLabelText('Organization Admin sidebar', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
  ])('rejects open redirect target %s in canAccessPath and location.state.from', async (target) => {
    expect(canAccessPath(adminAccess, target)).toBe(false);
    expect(canAccessPath(employeeAccess, target)).toBe(false);

    mockSignInWithPassword.mockResolvedValue({
      data: { session: fakeSession, user: fakeSession.user },
      error: null,
    });
    mockRpc.mockResolvedValue({ data: employeeAccess, error: null });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: { pathname: target } } }]}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'emp@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'correct-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByLabelText('Employee Portal sidebar', {}, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it.each([
    ['RPC error object', { data: null, error: { message: 'permission denied for function' } }],
    ['null payload', { data: null, error: null }],
    ['string payload', { data: 'unexpected', error: null }],
    ['non-array organizations', { data: { is_platform_user: true, organizations: 'bad' }, error: null }],
    [
      'invalid portal_type entry',
      {
        data: {
          is_platform_user: false,
          organizations: [
            { id: 'org-x', name: 'Evil', status: 'active', portal_type: 'super_admin', role_key: 'owner' },
          ],
        },
        error: null,
      },
    ],
    [
      'missing required fields',
      {
        data: {
          is_platform_user: false,
          organizations: [{ id: 123, portal_type: 'admin' }],
        },
        error: null,
      },
    ],
  ])('fails closed to No workspace access when my_portal_access returns %s', async (_label, rpcResult) => {
    mockSignInWithPassword.mockResolvedValue({
      data: { session: fakeSession, user: fakeSession.user },
      error: null,
    });
    mockRpc.mockResolvedValue(rpcResult);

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
    expect(screen.queryByLabelText('Organization Admin sidebar')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Employee Portal sidebar')).not.toBeInTheDocument();
  });

  type SignInErrorScenario =
    | {
        mode: 'resolve';
        result: { data: { session: null; user: null }; error: { message: string } };
      }
    | {
        mode: 'reject';
        error: Error;
      };

  const signInErrorCases: Array<[string, SignInErrorScenario]> = [
    [
      'wrong password',
      {
        mode: 'resolve',
        result: { data: { session: null, user: null }, error: { message: 'Invalid login credentials' } },
      },
    ],
    [
      'unconfirmed email',
      {
        mode: 'resolve',
        result: { data: { session: null, user: null }, error: { message: 'Email not confirmed' } },
      },
    ],
    [
      'rate limit',
      {
        mode: 'resolve',
        result: {
          data: { session: null, user: null },
          error: { message: 'For security purposes, you can only request this after 60 seconds.' },
        },
      },
    ],
    ['network failure', { mode: 'reject', error: new TypeError('Failed to fetch') }],
  ];

  it.each(signInErrorCases)('shows identical generic login error on %s', async (_label, scenario) => {
    if (scenario.mode === 'resolve') {
      mockSignInWithPassword.mockResolvedValue(scenario.result);
    } else {
      mockSignInWithPassword.mockRejectedValue(scenario.error);
    }

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Welcome back' });
    await user.type(screen.getByLabelText(/work email/i), 'target@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'some-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(GENERIC_LOGIN_ERROR);
    expect(alert.textContent).toBe(GENERIC_LOGIN_ERROR);
  });

  it.each(['/organization', '/organization/leads'])(
    'redirects employee-only user away from %s and never renders Organization Admin layout',
    async (adminPath) => {
      mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
      mockRpc.mockResolvedValue({ data: employeeAccess, error: null });

      render(
        <MemoryRouter initialEntries={[adminPath]}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(
        await screen.findByLabelText('Employee Portal sidebar', {}, { timeout: 5000 }),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText('Organization Admin sidebar')).not.toBeInTheDocument();
      expect(screen.queryByText('Lead Assignment Rules')).not.toBeInTheDocument();
    },
  );

  it('logs out cleanly from the Employee mobile bottom bar More drawer', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockRpc.mockResolvedValue({ data: employeeAccess, error: null });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/employee']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const bottomBar = await screen.findByLabelText('Employee mobile navigation', {}, { timeout: 5000 });
    await user.click(within(bottomBar).getByRole('button', { name: 'More' }));
    const drawer = screen.getByLabelText('Employee Portal mobile drawer');
    await user.click(within(drawer).getByRole('button', { name: 'Logout' }));

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('handles expired/invalid reset link without crashing on /reset-password', async () => {
    mockUpdateUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Auth session missing!' },
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/reset-password#error=access_denied&error_code=otp_expired']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /set a new password/i });
    await user.type(screen.getByLabelText(/^new password$/i), 'strongpass123');
    await user.type(screen.getByLabelText(/confirm new password/i), 'strongpass123');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/may have expired/i);
  });

  it('still shows the generic forgot-password message if the network call throws', async () => {
    mockResetPasswordForEmail.mockRejectedValue(new TypeError('Failed to fetch'));

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /forgot password/i });
    await user.type(screen.getByLabelText(/work email/i), 'network@example.com');
    await user.click(screen.getByRole('button', { name: /send reset link/i }));

    expect(await screen.findByRole('status')).toHaveTextContent(FORGOT_PASSWORD_MESSAGE);
  });
});

