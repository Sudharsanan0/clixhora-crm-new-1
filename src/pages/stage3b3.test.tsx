import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import { AuthProvider } from '@/lib/auth';
import { GENERIC_LOGIN_ERROR, type PortalAccess } from '@/lib/auth-context';
import { ThemeProvider } from '@/lib/theme';
import { SUPER_ADMIN_IDLE_TIMEOUT_MS, SuperAdminLayout } from '@/layouts/SuperAdminLayout';
import {
  MFA_AAL_CHECK_ERROR,
  MFA_INVALID_CODE_ERROR,
  MFA_MAX_ATTEMPTS_ERROR,
  SUPER_ADMIN_IDLE_LOGOUT_MESSAGE,
  SuperAdminLoginPage,
} from '@/pages/SuperAdminLoginPage';

const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockRpc = vi.fn();
const mockMfaListFactors = vi.fn();
const mockMfaUnenroll = vi.fn();
const mockMfaEnroll = vi.fn();
const mockMfaChallenge = vi.fn();
const mockMfaVerify = vi.fn();
const mockMfaChallengeAndVerify = vi.fn();
const mockMfaGetAal = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
      mfa: {
        listFactors: (...args: unknown[]) => mockMfaListFactors(...args),
        unenroll: (...args: unknown[]) => mockMfaUnenroll(...args),
        enroll: (...args: unknown[]) => mockMfaEnroll(...args),
        challenge: (...args: unknown[]) => mockMfaChallenge(...args),
        verify: (...args: unknown[]) => mockMfaVerify(...args),
        challengeAndVerify: (...args: unknown[]) => mockMfaChallengeAndVerify(...args),
        getAuthenticatorAssuranceLevel: (...args: unknown[]) => mockMfaGetAal(...args),
      },
    },
    rpc: (...args: unknown[]) => mockRpc(...args),
  },
}));

const fakeSession = {
  access_token: 'super-admin-token',
  refresh_token: 'super-admin-refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'platform-user-1',
    email: 'owner@yajamaan.internal',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
  },
} as unknown as Session;

const nonPlatformAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    { id: 'org-1', name: 'Acme Realty', status: 'active', portal_type: 'admin', role_key: 'owner' },
  ],
};

const platformAccess: PortalAccess = {
  is_platform_user: true,
  organizations: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
  mockSignOut.mockResolvedValue({ error: null });
  mockSignInWithPassword.mockResolvedValue({ data: { session: fakeSession }, error: null });
  mockRpc.mockImplementation((fnName: string) => {
    if (fnName === 'my_portal_access') {
      return Promise.resolve({ data: platformAccess, error: null });
    }
    if (fnName === 'platform_list_organizations') {
      return Promise.resolve({ data: [], error: null });
    }
    return Promise.resolve({ data: null, error: null });
  });
  mockMfaGetAal.mockResolvedValue({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null });
  mockMfaListFactors.mockResolvedValue({ data: { totp: [], phone: [], all: [] }, error: null });
  mockMfaUnenroll.mockResolvedValue({ data: { id: 'old-factor' }, error: null });
  mockMfaEnroll.mockResolvedValue({
    data: {
      id: 'new-factor-1',
      totp: {
        qr_code: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        secret: 'JBSWY3DPEHPK3PXP',
        uri: 'otpauth://totp/Yajamaan:owner@yajamaan.internal?secret=JBSWY3DPEHPK3PXP',
      },
    },
    error: null,
  });
  mockMfaChallenge.mockResolvedValue({ data: { id: 'challenge-1' }, error: null });
  mockMfaVerify.mockResolvedValue({ data: { access_token: 'aal2-token' }, error: null });
  mockMfaChallengeAndVerify.mockResolvedValue({ data: { access_token: 'aal2-token' }, error: null });
});

afterEach(() => {
  vi.useRealTimers();
});

async function submitCredentials(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('heading', { name: 'Super Admin Login' });
  await user.type(screen.getByLabelText(/^email$/i), 'owner@yajamaan.internal');
  await user.type(screen.getByLabelText(/^password$/i), 'StrongPass!123');
  await user.click(screen.getByRole('button', { name: /continue/i }));
}

describe('Stage 3B-3 Super Admin Login, MFA, Guard & Dashboard', () => {
  it('adds meta robots noindex on /super-admin/login and cleans it up on unmount', async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: 'Super Admin Login' });
    const meta = document.head.querySelector('meta[name="robots"]');
    expect(meta).not.toBeNull();
    expect(meta).toHaveAttribute('content', 'noindex');

    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('signs out non-platform user and shows the generic error message', async () => {
    const user = userEvent.setup();
    mockRpc.mockResolvedValueOnce({ data: nonPlatformAccess, error: null });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC_LOGIN_ERROR);
    expect(mockMfaListFactors).not.toHaveBeenCalled();
  });

  it('unenrolls stale unverified TOTP factor before enrolling, and renders QR code via <img> only', async () => {
    const user = userEvent.setup();
    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [{ id: 'stale-unverified-1', factor_type: 'totp', status: 'unverified' }],
        phone: [],
        all: [{ id: 'stale-unverified-1', factor_type: 'totp', status: 'unverified' }],
      },
      error: null,
    });
    mockMfaGetAal
      .mockResolvedValueOnce({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null })
      .mockResolvedValueOnce({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null })
      .mockResolvedValueOnce({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);

    expect(await screen.findByRole('heading', { name: /enrol totp mfa/i })).toBeInTheDocument();
    expect(mockMfaUnenroll).toHaveBeenCalledWith({ factorId: 'stale-unverified-1' });
    expect(mockMfaEnroll).toHaveBeenCalledWith({
      factorType: 'totp',
      friendlyName: 'Yajamaan Super Admin',
    });

    // QR code MUST be rendered strictly via <img>, never inline <svg> HTML.
    const qrImg = screen.getByRole('img', { name: /totp authenticator qr code/i });
    expect(qrImg.tagName).toBe('IMG');
    expect(qrImg).toHaveAttribute(
      'src',
      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    );
    expect(qrImg.closest('div')?.querySelector('svg')).toBeNull();
    expect(screen.getByTestId('mfa-secret')).toHaveTextContent('JBSWY3DPEHPK3PXP');

    await user.type(screen.getByLabelText(/6-digit authentication code/i), '123456');
    await user.click(screen.getByRole('button', { name: /verify and continue/i }));

    await waitFor(() =>
      expect(mockMfaChallengeAndVerify).toHaveBeenCalledWith({
        factorId: 'new-factor-1',
        code: '123456',
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('shows the 6-digit verification screen when a verified TOTP factor exists', async () => {
    const user = userEvent.setup();
    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });
    mockMfaGetAal
      .mockResolvedValueOnce({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null })
      .mockResolvedValueOnce({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null })
      .mockResolvedValueOnce({ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: null });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);

    expect(
      await screen.findByRole('heading', { name: /enter verification code/i }),
    ).toBeInTheDocument();
    expect(mockMfaUnenroll).not.toHaveBeenCalled();
    expect(mockMfaEnroll).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/6-digit authentication code/i), '654321');
    await user.click(screen.getByRole('button', { name: /verify code/i }));

    await waitFor(() => {
      expect(mockMfaChallenge).toHaveBeenCalledWith({ factorId: 'verified-factor-1' });
      expect(mockMfaVerify).toHaveBeenCalledWith({
        factorId: 'verified-factor-1',
        challengeId: 'challenge-1',
        code: '654321',
      });
    });
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('shows Invalid code message and signs out back to sign-in after 5 failed attempts', async () => {
    const user = userEvent.setup();
    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });
    mockMfaVerify.mockResolvedValue({ data: null, error: { message: 'Invalid TOTP code' } });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);
    await screen.findByRole('heading', { name: /enter verification code/i });

    for (let i = 1; i <= 4; i += 1) {
      await user.type(screen.getByLabelText(/6-digit authentication code/i), '000000');
      await user.click(screen.getByRole('button', { name: /verify code/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(MFA_INVALID_CODE_ERROR);
    }

    expect(mockSignOut).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/6-digit authentication code/i), '000000');
    await user.click(screen.getByRole('button', { name: /verify code/i }));

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(MFA_MAX_ATTEMPTS_ERROR);
  });

  it('blocks /super-admin when session is aal1 and redirects to MFA step', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockMfaGetAal.mockResolvedValue({
      data: { currentLevel: 'aal1', nextLevel: 'aal2' },
      error: null,
    });
    mockMfaListFactors.mockResolvedValue({
      data: {
        totp: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });

    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /enter verification code/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders organization rows on dashboard when authenticated with aal2', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockMfaGetAal.mockResolvedValue({
      data: { currentLevel: 'aal2', nextLevel: 'aal2' },
      error: null,
    });
    mockRpc.mockImplementation((fnName: string) => {
      if (fnName === 'my_portal_access') {
        return Promise.resolve({ data: platformAccess, error: null });
      }
      if (fnName === 'platform_list_organizations') {
        return Promise.resolve({
          data: [
            {
              id: 'org-1',
              name: 'Test Realty',
              status: 'trialing',
              trial_ends_at: '2026-12-30T00:00:00Z',
              created_at: '2026-12-16T00:00:00Z',
              member_count: 3,
            },
            {
              id: 'org-2',
              name: 'Test Academy',
              status: 'active',
              trial_ends_at: null,
              created_at: '2026-12-10T00:00:00Z',
              member_count: 5,
            },
          ],
          error: null,
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Test Realty')).toBeInTheDocument();
    expect(screen.getByText('Test Academy')).toBeInTheDocument();
    expect(screen.getByText('trialing')).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('shows safe error messages and never raw RPC error text on dashboard failure', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockMfaGetAal.mockResolvedValue({
      data: { currentLevel: 'aal2', nextLevel: 'aal2' },
      error: null,
    });
    mockRpc.mockImplementation((fnName: string) => {
      if (fnName === 'my_portal_access') {
        return Promise.resolve({ data: platformAccess, error: null });
      }
      if (fnName === 'platform_list_organizations') {
        return Promise.resolve({
          data: null,
          error: { code: '42501', message: 'internal postgres secret detail' },
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const forbiddenAlert = await screen.findByRole('alert');
    expect(forbiddenAlert).toHaveTextContent('Access denied');
    expect(forbiddenAlert).not.toHaveTextContent('internal postgres secret detail');
    unmount();

    mockRpc.mockImplementation((fnName: string) => {
      if (fnName === 'my_portal_access') {
        return Promise.resolve({ data: platformAccess, error: null });
      }
      if (fnName === 'platform_list_organizations') {
        return Promise.resolve({
          data: null,
          error: { code: 'XX000', message: 'raw database stack trace' },
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const genericAlert = await screen.findByRole('alert');
    expect(genericAlert).toHaveTextContent('Unable to load organizations');
    expect(genericAlert).not.toHaveTextContent('raw database stack trace');
  });

  it('signs out after 30 minutes of inactivity and redirects with security message', async () => {
    vi.useFakeTimers();
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });

    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <ThemeProvider>
          <AuthProvider>
            <Routes>
              <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
              <Route path="/super-admin" element={<SuperAdminLayout />}>
                <Route index element={<div>Protected SA content</div>} />
              </Route>
            </Routes>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByText('Protected SA content')).toBeInTheDocument();

    // Activity at 20 minutes resets the timer.
    await act(async () => {
      vi.advanceTimersByTime(20 * 60 * 1000);
      fireEvent.mouseMove(window);
      await Promise.resolve();
    });
    expect(mockSignOut).not.toHaveBeenCalled();

    // 29 minutes later: still active.
    await act(async () => {
      vi.advanceTimersByTime(29 * 60 * 1000);
      await Promise.resolve();
    });
    expect(mockSignOut).not.toHaveBeenCalled();

    // Final minute triggers idle sign-out.
    await act(async () => {
      vi.advanceTimersByTime(SUPER_ADMIN_IDLE_TIMEOUT_MS - 29 * 60 * 1000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(SUPER_ADMIN_IDLE_LOGOUT_MESSAGE);
  });

  it('treats an AAL error in beginMfaFlow as aal1 and continues to MFA verification without signing out', async () => {
    const user = userEvent.setup();
    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });
    mockMfaGetAal.mockResolvedValueOnce({
      data: { currentLevel: 'aal2', nextLevel: 'aal2' },
      error: { message: 'AAL check failed' },
    });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);

    expect(
      await screen.findByRole('heading', { name: /enter verification code/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('signs out and shows error when post-verify AAL check errors', async () => {
    const user = userEvent.setup();
    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-factor-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });
    mockMfaGetAal
      .mockResolvedValueOnce({ data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null })
      .mockResolvedValueOnce({
        data: { currentLevel: 'aal2', nextLevel: 'aal2' },
        error: { message: 'Post-verify AAL check failed' },
      });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);
    await screen.findByRole('heading', { name: /enter verification code/i });

    await user.type(screen.getByLabelText(/6-digit authentication code/i), '654321');
    await user.click(screen.getByRole('button', { name: /verify code/i }));

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(MFA_AAL_CHECK_ERROR);
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
  });
});

