import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import { EmployeeLayout } from '@/layouts/EmployeeLayout';
import { OrganizationLayout } from '@/layouts/OrganizationLayout';
import { SUPER_ADMIN_IDLE_TIMEOUT_MS, SuperAdminLayout } from '@/layouts/SuperAdminLayout';
import { AuthProvider } from '@/lib/auth';
import type { PortalAccess } from '@/lib/auth-context';
import { ThemeProvider } from '@/lib/theme';
import {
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
  access_token: 'qa-super-admin-token',
  refresh_token: 'qa-super-admin-refresh',
  expires_in: 3600,
  token_type: 'bearer',
  user: {
    id: 'qa-platform-user-1',
    email: 'qa-owner@yajamaan.internal',
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
  },
} as unknown as Session;

const platformAccess: PortalAccess = {
  is_platform_user: true,
  organizations: [],
};

const orgAdminAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    { id: 'org-1', name: 'Test Realty', status: 'active', portal_type: 'admin', role_key: 'owner' },
  ],
};

const employeeAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    {
      id: 'org-1',
      name: 'Test Realty',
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
  mockMfaGetAal.mockResolvedValue({
    data: { currentLevel: 'aal1', nextLevel: 'aal2' },
    error: null,
  });
  mockMfaListFactors.mockResolvedValue({ data: { totp: [], phone: [], all: [] }, error: null });
  mockMfaUnenroll.mockResolvedValue({ data: { id: 'old-factor' }, error: null });
  mockMfaEnroll.mockResolvedValue({
    data: {
      id: 'qa-factor-1',
      totp: {
        qr_code: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        secret: 'JBSWY3DPEHPK3PXP',
        uri: 'otpauth://totp/Yajamaan:qa-owner@yajamaan.internal?secret=JBSWY3DPEHPK3PXP',
      },
    },
    error: null,
  });
  mockMfaChallenge.mockResolvedValue({ data: { id: 'qa-challenge-1' }, error: null });
  mockMfaVerify.mockResolvedValue({ data: { access_token: 'qa-aal2-token' }, error: null });
  mockMfaChallengeAndVerify.mockResolvedValue({
    data: { access_token: 'qa-aal2-token' },
    error: null,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

async function submitCredentials(user: ReturnType<typeof userEvent.setup>) {
  await screen.findByRole('heading', { name: 'Super Admin Login' });
  await user.type(screen.getByLabelText(/^email$/i), 'qa-owner@yajamaan.internal');
  await user.type(screen.getByLabelText(/^password$/i), 'StrongPass!123');
  await user.click(screen.getByRole('button', { name: /continue/i }));
}

describe('Stage 3B-3 Adversarial QA', () => {
  it('blocks an aal1 session with is_platform_user=true from dashboard and deep /super-admin/* paths', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockMfaGetAal.mockResolvedValue({
      data: { currentLevel: 'aal1', nextLevel: 'aal2' },
      error: null,
    });
    mockMfaListFactors.mockResolvedValue({
      data: {
        totp: [{ id: 'verified-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });

    for (const path of [
      '/super-admin',
      '/super-admin/organizations',
      '/super-admin/system/data-requests',
      '/super-admin/settings',
    ]) {
      const { unmount } = render(
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(
        await screen.findByRole('heading', { name: /enter verification code/i }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('complementary', { name: 'Super Admin sidebar' }),
      ).not.toBeInTheDocument();
      unmount();
    }
  });

  it('fails closed when getAuthenticatorAssuranceLevel returns an error or rejects', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockMfaListFactors.mockResolvedValue({
      data: {
        totp: [{ id: 'verified-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });

    // Case 1: returns error with null data -> treated as aal1, redirects cleanly to MFA verify step
    mockMfaGetAal.mockResolvedValue({
      data: null,
      error: { message: 'AAL lookup failed' },
    });

    const first = render(
      <MemoryRouter initialEntries={['/super-admin/organizations']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: /enter verification code/i }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('complementary', { name: 'Super Admin sidebar' }),
    ).not.toBeInTheDocument();
    first.unmount();

    // Case 2: throws/rejects
    mockMfaGetAal.mockRejectedValue(new Error('network boom'));

    const second = render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    second.unmount();
  });

  it('blocks a 6th MFA code attempt after 5 invalid attempts and resets to credentials', async () => {
    const user = userEvent.setup();
    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [{ id: 'verified-1', factor_type: 'totp', status: 'verified' }],
        phone: [],
        all: [{ id: 'verified-1', factor_type: 'totp', status: 'verified' }],
      },
      error: null,
    });
    mockMfaVerify.mockResolvedValue({ data: null, error: { message: 'Invalid TOTP' } });

    render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);
    await screen.findByRole('heading', { name: /enter verification code/i });

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await user.type(screen.getByLabelText(/6-digit authentication code/i), '111111');
      await user.click(screen.getByRole('button', { name: /verify code/i }));
      expect(await screen.findByRole('alert')).toHaveTextContent(MFA_INVALID_CODE_ERROR);
    }
    expect(mockMfaVerify).toHaveBeenCalledTimes(4);
    expect(mockSignOut).not.toHaveBeenCalled();

    // 5th invalid attempt locks out and signs out.
    await user.type(screen.getByLabelText(/6-digit authentication code/i), '111111');
    await user.click(screen.getByRole('button', { name: /verify code/i }));

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
    expect(mockMfaVerify).toHaveBeenCalledTimes(5);
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(MFA_MAX_ATTEMPTS_ERROR);

    // The 6-digit code input is gone; no 6th verification attempt can be made.
    expect(screen.queryByLabelText(/6-digit authentication code/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /verify code/i })).not.toBeInTheDocument();
    expect(mockMfaVerify).toHaveBeenCalledTimes(5);
  });

  it('does not inject HTML for a malicious friendlyName or QR code value', async () => {
    const user = userEvent.setup();
    const xssQr = '"><script>window.__qaXss=1</script><img src=x onerror="window.__qaXss=2">';
    const maliciousFriendlyName = '<img src=x onerror="window.__qaXss=3">';

    mockMfaListFactors.mockResolvedValueOnce({
      data: {
        totp: [
          {
            id: 'unverified-xss',
            factor_type: 'totp',
            status: 'unverified',
            friendly_name: maliciousFriendlyName,
          },
        ],
        phone: [],
        all: [
          {
            id: 'unverified-xss',
            factor_type: 'totp',
            status: 'unverified',
            friendly_name: maliciousFriendlyName,
          },
        ],
      },
      error: null,
    });
    mockMfaEnroll.mockResolvedValueOnce({
      data: {
        id: 'qa-factor-xss',
        totp: {
          qr_code: xssQr,
          secret: '<script>window.__qaXss=4</script>',
          uri: 'otpauth://totp/Yajamaan:qa?secret=ABC',
        },
      },
      error: null,
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/super-admin/login']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    await submitCredentials(user);
    expect(await screen.findByRole('heading', { name: /enrol totp mfa/i })).toBeInTheDocument();

    // QR must only be inside an <img> src attribute, never injected as raw HTML.
    const qrImg = screen.getByRole('img', { name: /totp authenticator qr code/i });
    expect(qrImg.tagName).toBe('IMG');
    expect(qrImg).toHaveAttribute('src', xssQr);
    expect(container.querySelectorAll('script')).toHaveLength(0);
    // Only the BrandLogo and QR <img> elements exist; no injected <img src="x"> element.
    expect(container.querySelectorAll('img')).toHaveLength(2);
    expect(container.querySelectorAll('img[src="x"]')).toHaveLength(0);
    expect(qrImg.closest('div')?.querySelector('svg')).toBeNull();

    // Secret must be escaped text inside <code>, never injected as HTML.
    const secretEl = screen.getByTestId('mfa-secret');
    expect(secretEl.textContent).toBe('<script>window.__qaXss=4</script>');
    expect(secretEl.querySelector('script')).toBeNull();
    expect((window as unknown as Record<string, unknown>).__qaXss).toBeUndefined();
  });

  it('fails closed when my_portal_access returns an error on /super-admin', async () => {
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockMfaGetAal.mockResolvedValue({
      data: { currentLevel: 'aal2', nextLevel: 'aal2' },
      error: null,
    });
    mockRpc.mockImplementation((fnName: string) => {
      if (fnName === 'my_portal_access') {
        return Promise.resolve({
          data: null,
          error: { code: '500', message: 'database unavailable' },
        });
      }
      return Promise.resolve({ data: [], error: null });
    });

    render(
      <MemoryRouter initialEntries={['/super-admin/organizations']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Dashboard' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('complementary', { name: 'Super Admin sidebar' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders "Access denied" and no data when platform_list_organizations returns 42501', async () => {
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
          data: [{ id: 'leak-1', name: 'Should Not Render', status: 'active', member_count: 99 }],
          error: { code: '42501', message: 'permission denied for function' },
        });
      }
      return Promise.resolve({ data: null, error: null });
    });

    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Access denied');
    expect(alert).not.toHaveTextContent('permission denied for function');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('Should Not Render')).not.toBeInTheDocument();
  });

  it('resets the Super Admin idle timer on activity and signs out after 30 minutes of inactivity', async () => {
    vi.useFakeTimers();
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });

    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <ThemeProvider>
          <AuthProvider>
            <Routes>
              <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
              <Route path="/super-admin" element={<SuperAdminLayout />}>
                <Route index element={<div>SA Workspace</div>} />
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

    expect(screen.getByText('SA Workspace')).toBeInTheDocument();

    // Advance 25 min, then trigger keydown activity -> timer must reset.
    await act(async () => {
      vi.advanceTimersByTime(25 * 60 * 1000);
      fireEvent.keyDown(window, { key: 'a' });
      await Promise.resolve();
    });
    expect(mockSignOut).not.toHaveBeenCalled();

    // Advance 25 more min (50 min total, 25 min since activity) -> still signed in.
    await act(async () => {
      vi.advanceTimersByTime(25 * 60 * 1000);
      await Promise.resolve();
    });
    expect(mockSignOut).not.toHaveBeenCalled();

    // Advance final 5 min (30 min since activity) -> signed out.
    await act(async () => {
      vi.advanceTimersByTime(5 * 60 * 1000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(SUPER_ADMIN_IDLE_LOGOUT_MESSAGE);
  });

  it('does NOT sign out Organization or Employee portals after 30+ minutes of inactivity', async () => {
    vi.useFakeTimers();

    // Organization portal
    mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
    mockRpc.mockResolvedValue({ data: orgAdminAccess, error: null });

    const orgRender = render(
      <MemoryRouter initialEntries={['/organization']}>
        <ThemeProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<div>Unified Login</div>} />
              <Route path="/organization" element={<OrganizationLayout />}>
                <Route index element={<div>Org Workspace</div>} />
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
    expect(screen.getByText('Org Workspace')).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(SUPER_ADMIN_IDLE_TIMEOUT_MS + 30 * 60 * 1000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(screen.getByText('Org Workspace')).toBeInTheDocument();
    orgRender.unmount();

    // Employee portal
    mockRpc.mockResolvedValue({ data: employeeAccess, error: null });

    render(
      <MemoryRouter initialEntries={['/employee']}>
        <ThemeProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<div>Unified Login</div>} />
              <Route path="/employee" element={<EmployeeLayout />}>
                <Route index element={<div>Employee Workspace</div>} />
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
    expect(screen.getByText('Employee Workspace')).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(SUPER_ADMIN_IDLE_TIMEOUT_MS + 30 * 60 * 1000);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(screen.getByText('Employee Workspace')).toBeInTheDocument();
  });
});
