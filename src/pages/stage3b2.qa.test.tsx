import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import { canAccessPath, type PortalAccess } from '@/lib/auth-context';
import { ACTIVATE_INVITE_ERROR_MESSAGE } from '@/pages/AcceptInvitePage';

const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockSignUp = vi.fn();
const mockSignInWithPassword = vi.fn();
const mockSignOut = vi.fn();
const mockUpdateUser = vi.fn();
const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockInvoke = vi.fn();
const mockUnsubscribe = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    },
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (...args: unknown[]) => mockFrom(...args),
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

function makeSession(overrides: {
  userId?: string;
  email?: string;
  userMetadata?: Record<string, unknown>;
  invitedAt?: string | null;
} = {}): Session {
  return {
    access_token: 'test-token',
    refresh_token: 'test-refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: overrides.userId ?? 'qa-user-1',
      email: overrides.email ?? 'qa@example.com',
      app_metadata: {},
      user_metadata: overrides.userMetadata ?? {},
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00Z',
      invited_at: overrides.invitedAt ?? undefined,
    },
  } as unknown as Session;
}

const emptyAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [],
};

const adminAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    {
      id: 'org-qa-1',
      name: 'QA Realty',
      status: 'trialing',
      portal_type: 'admin',
      role_key: 'owner',
    },
  ],
};

const employeeAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    {
      id: 'org-qa-1',
      name: 'QA Realty',
      status: 'active',
      portal_type: 'employee',
      role_key: 'sales_executive',
    },
  ],
};

function setupFromMock(options?: {
  memberships?: Array<{
    id: string;
    user_id: string;
    portal_type: 'admin' | 'employee';
    status: string;
    role: { id: string; key: string; name: string };
  }>;
  profiles?: Array<{ id: string; full_name: string | null }>;
  roles?: Array<{ id: string; key: string; name: string }>;
}) {
  const memberships = options?.memberships ?? [
    {
      id: 'mem-1',
      user_id: 'user-owner',
      portal_type: 'admin' as const,
      status: 'active',
      role: { id: 'role-owner', key: 'owner', name: 'Owner' },
    },
  ];
  const profiles = options?.profiles ?? [{ id: 'user-owner', full_name: 'Owner Name' }];
  const roles = options?.roles ?? [
    { id: 'role-owner', key: 'owner', name: 'Owner' },
    { id: 'role-admin', key: 'admin', name: 'Admin' },
    { id: 'role-sales', key: 'sales_executive', name: 'Sales Executive' },
  ];

  mockFrom.mockImplementation((table: string) => {
    if (table === 'organization_memberships') {
      return {
        select: () => ({
          eq: async () => ({ data: memberships, error: null }),
        }),
      };
    }
    if (table === 'roles') {
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({ data: roles, error: null }),
          }),
        }),
      };
    }
    if (table === 'profiles') {
      return {
        select: () => ({
          in: async () => ({ data: profiles, error: null }),
        }),
      };
    }
    return {
      select: () => ({
        eq: async () => ({ data: [], error: null }),
      }),
    };
  });
}

describe('Stage 3B-2 Independent QA Adversarial Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: mockUnsubscribe } },
    });
    mockUpdateUser.mockResolvedValue({ data: { user: {} }, error: null });
    setupFromMock();
  });

  describe('Auth callback once-only & error recovery', () => {
    it('calls create_organization_with_owner exactly once when 3 callback instances run in parallel', async () => {
      const userId = 'qa-parallel-user';
      const session = makeSession({
        userId,
        userMetadata: { pending_org_name: 'Parallel Corp' },
      });

      let resolveCreate!: (value: { data: unknown; error: null }) => void;
      const pendingCreate = new Promise<{ data: unknown; error: null }>((resolve) => {
        resolveCreate = resolve;
      });

      let orgCreated = false;
      mockGetSession.mockResolvedValue({ data: { session } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'my_portal_access') {
          return Promise.resolve({
            data: orgCreated ? adminAccess : emptyAccess,
            error: null,
          });
        }
        if (fn === 'create_organization_with_owner') {
          return pendingCreate;
        }
        return Promise.resolve({ data: null, error: null });
      });

      const view1 = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );
      const view2 = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );
      const view3 = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await waitFor(() => {
        const createCalls = mockRpc.mock.calls.filter(
          (call) => call[0] === 'create_organization_with_owner',
        );
        expect(createCalls.length).toBeGreaterThanOrEqual(1);
      });

      orgCreated = true;
      resolveCreate({ data: { organization_id: 'org-qa-1' }, error: null });

      await waitFor(() => {
        const createCalls = mockRpc.mock.calls.filter(
          (call) => call[0] === 'create_organization_with_owner',
        );
        expect(createCalls).toHaveLength(1);
      });

      view1.unmount();
      view2.unmount();
      view3.unmount();
    });

    it('shows a safe message when create errors, and retry creates only once', async () => {
      const userId = 'qa-retry-user';
      const session = makeSession({
        userId,
        userMetadata: { pending_org_name: 'Retry Corp' },
      });

      let createAttempt = 0;
      let orgCreated = false;

      mockGetSession.mockResolvedValue({ data: { session } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'my_portal_access') {
          return Promise.resolve({
            data: orgCreated ? adminAccess : emptyAccess,
            error: null,
          });
        }
        if (fn === 'create_organization_with_owner') {
          createAttempt += 1;
          if (createAttempt === 1) {
            return Promise.resolve({
              data: null,
              error: { message: 'INTERNAL_PG_ERROR: constraint xyz_secret' },
            });
          }
          orgCreated = true;
          return Promise.resolve({ data: { organization_id: 'org-qa-1' }, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      });

      const first = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'We confirmed your account, but could not finish creating your workspace.',
      );
      expect(alert.textContent).not.toContain('INTERNAL_PG_ERROR');
      expect(alert.textContent).not.toContain('xyz_secret');
      first.unmount();

      // Retry after error: lock was cleared so attempt #2 succeeds once.
      const second = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(createAttempt).toBe(2);
      });
      second.unmount();

      // Third visit: existing org is present, so create is NEVER called again.
      const third = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('my_portal_access');
      });
      expect(createAttempt).toBe(2);
      third.unmount();
    });

    it('B-7: ignores a stale creating lock older than 60s and proceeds normally', async () => {
      const userId = 'qa-stale-lock-user';
      const lockKey = `yajamaan-org-provision:${userId}`;
      window.localStorage.setItem(
        lockKey,
        JSON.stringify({ state: 'creating', at: Date.now() - 61_000 }),
      );

      const session = makeSession({
        userId,
        userMetadata: { pending_org_name: 'Stale Recovery Corp' },
      });

      let orgCreated = false;
      mockGetSession.mockResolvedValue({ data: { session } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'my_portal_access') {
          return Promise.resolve({
            data: orgCreated ? adminAccess : emptyAccess,
            error: null,
          });
        }
        if (fn === 'create_organization_with_owner') {
          orgCreated = true;
          return Promise.resolve({ data: { organization_id: 'org-qa-1' }, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      });

      render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
      const createCalls = mockRpc.mock.calls.filter(
        (call) => call[0] === 'create_organization_with_owner',
      );
      expect(createCalls).toHaveLength(1);
    });

    it('B-7: shows waiting message while a fresh creating lock exists, then succeeds once access appears', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const userId = 'qa-fresh-lock-user';
        const lockKey = `yajamaan-org-provision:${userId}`;
        window.localStorage.setItem(
          lockKey,
          JSON.stringify({ state: 'creating', at: Date.now() }),
        );

        const session = makeSession({
          userId,
          userMetadata: { pending_org_name: 'Fresh Lock Corp' },
        });

        let accessChecks = 0;
        mockGetSession.mockResolvedValue({ data: { session } });
        mockRpc.mockImplementation((fn: string) => {
          if (fn === 'my_portal_access') {
            accessChecks += 1;
            // First 2 checks (initial + 1st poll) return empty; 3rd check returns org access.
            return Promise.resolve({
              data: accessChecks >= 3 ? adminAccess : emptyAccess,
              error: null,
            });
          }
          return Promise.resolve({ data: null, error: null });
        });

        render(
          <MemoryRouter initialEntries={['/auth/callback']}>
            <AppRoutes />
          </MemoryRouter>,
        );

        expect(
          await screen.findByText('Still setting up your workspace… please wait'),
        ).toBeInTheDocument();
        expect(screen.queryByText(/no workspace access/i)).not.toBeInTheDocument();

        // Advance past two 2-second poll intervals.
        await vi.advanceTimersByTimeAsync(2_000);
        expect(screen.queryByText(/no workspace access/i)).not.toBeInTheDocument();

        await vi.advanceTimersByTimeAsync(2_000);
        expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();

        const createCalls = mockRpc.mock.calls.filter(
          (call) => call[0] === 'create_organization_with_owner',
        );
        expect(createCalls).toHaveLength(0);
        expect(accessChecks).toBeGreaterThanOrEqual(3);
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('XSS & unusual input handling on Employees page', () => {
    it('renders malicious org name and full name (<script>, very long, emoji) as plain text with no crash', async () => {
      const maliciousOrgName = `<script>window.__xss=1</script> ${'O'.repeat(120)} 🏢🚀`;
      const maliciousFullName = `<script>alert('xss')</script> <img src=x onerror=alert(1)> ${'N'.repeat(200)} 🔥✨`;

      const maliciousAdminAccess: PortalAccess = {
        is_platform_user: false,
        organizations: [
          {
            id: 'org-xss',
            name: maliciousOrgName,
            status: 'trialing',
            portal_type: 'admin',
            role_key: 'owner',
          },
        ],
      };

      setupFromMock({
        memberships: [
          {
            id: 'mem-xss',
            user_id: 'user-xss',
            portal_type: 'admin',
            status: 'active',
            role: { id: 'role-owner', key: 'owner', name: 'Owner' },
          },
        ],
        profiles: [{ id: 'user-xss', full_name: maliciousFullName }],
      });

      mockGetSession.mockResolvedValue({ data: { session: makeSession({ userId: 'user-xss' }) } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'org_member_directory') {
          return Promise.resolve({
            data: [
              {
                membership_id: 'mem-xss',
                user_id: 'user-xss',
                full_name: maliciousFullName,
                email: 'xss@example.com',
                role_key: 'owner',
                role_name: 'Owner',
                portal_type: 'admin',
                status: 'active',
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
            error: null,
          });
        }
        return Promise.resolve({ data: maliciousAdminAccess, error: null });
      });

      const { container } = render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await screen.findByText(maliciousFullName);
      expect(screen.getByText(new RegExp(`<script>window\\.__xss=1</script>`))).toBeInTheDocument();
      expect(container.querySelector('script')).toBeNull();
      expect(container.querySelector('img[src="x"]')).toBeNull();
      expect((window as unknown as { __xss?: number }).__xss).toBeUndefined();
    });
  });

  describe('Employee authorization & invite dialog tampering', () => {
    it('redirects an employee navigating to /organization/employees and never renders the page', async () => {
      mockGetSession.mockResolvedValue({ data: { session: makeSession({ userId: 'user-emp' }) } });
      mockRpc.mockResolvedValue({ data: employeeAccess, error: null });

      render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await screen.findByRole('navigation', { name: 'Employee Portal navigation' });
      expect(screen.queryByRole('button', { name: 'Invite employee' })).not.toBeInTheDocument();
      expect(screen.queryByText('Team members')).not.toBeInTheDocument();
    });

    it('cannot submit roleKey "owner" even if the DOM <select> option value is tampered with', async () => {
      const user = userEvent.setup();
      mockGetSession.mockResolvedValue({ data: { session: makeSession({ userId: 'user-owner' }) } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'org_member_directory') {
          return Promise.resolve({
            data: [
              {
                membership_id: 'mem-1',
                user_id: 'user-owner',
                full_name: 'Owner Name',
                email: 'owner@example.com',
                role_key: 'owner',
                role_name: 'Owner',
                portal_type: 'admin',
                status: 'active',
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
            error: null,
          });
        }
        return Promise.resolve({ data: adminAccess, error: null });
      });

      render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await user.click(await screen.findByRole('button', { name: 'Invite employee' }));
      const emailInput = await screen.findByLabelText('Email');
      const roleSelect = screen.getByLabelText('Role') as HTMLSelectElement;

      // Tamper with DOM option value to 'owner' and trigger change.
      const tamperedOption = document.createElement('option');
      tamperedOption.value = 'owner';
      tamperedOption.textContent = 'Owner (tampered)';
      roleSelect.appendChild(tamperedOption);
      fireEvent.change(roleSelect, { target: { value: 'owner' } });

      await user.type(emailInput, 'attacker@example.com');
      await user.click(screen.getByRole('button', { name: 'Send invitation' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Please select a valid role.');
      expect(mockInvoke).not.toHaveBeenCalled();
    });
  });

  describe('Accept invite error handling', () => {
    it('shows generic error message and never shows a portal when activate_my_invitation errors', async () => {
      const session = makeSession({
        userId: 'invited-existing',
        userMetadata: { password_set: true },
      });
      mockGetSession.mockResolvedValue({ data: { session } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'activate_my_invitation') {
          return Promise.resolve({
            data: null,
            error: { message: 'FATAL: relation secret_table does not exist' },
          });
        }
        return Promise.resolve({ data: emptyAccess, error: null });
      });

      render(
        <MemoryRouter initialEntries={['/employee/accept-invite#type=magiclink']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(ACTIVATE_INVITE_ERROR_MESSAGE);
      expect(alert.textContent).not.toContain('secret_table');
      expect(screen.queryByRole('navigation', { name: 'Employee Portal navigation' })).not.toBeInTheDocument();
      expect(
        screen.queryByRole('navigation', { name: 'Organization Admin navigation' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('B-1 path boundary tricks', () => {
    it('rejects /organizationX and /ORGANIZATION', () => {
      expect(canAccessPath(adminAccess, '/organizationX')).toBe(false);
      expect(canAccessPath(adminAccess, '/ORGANIZATION')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization')).toBe(true);
      expect(canAccessPath(adminAccess, '/organization/employees')).toBe(true);
    });

    it('rejects /organization/../employee and traversal tricks in canAccessPath', () => {
      // Changed per QA B-6
      expect(canAccessPath(adminAccess, '/organization/../employee')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization\\..\\employee')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization/%2e%2e/employee')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization/%2E%2E/employee')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization/%2femployee')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization/%5Cemployee')).toBe(false);
    });
  });

  describe('Employees invoke error handling (B-5 finding)', () => {
    it('never surfaces raw server messages for 403 and other non-409/429/500 statuses', async () => {
      // Changed per QA B-5
      const user = userEvent.setup();
      mockGetSession.mockResolvedValue({ data: { session: makeSession({ userId: 'user-owner' }) } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'org_member_directory') {
          return Promise.resolve({
            data: [
              {
                membership_id: 'mem-1',
                user_id: 'user-owner',
                full_name: 'Owner Name',
                email: 'owner@example.com',
                role_key: 'owner',
                role_name: 'Owner',
                portal_type: 'admin',
                status: 'active',
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
            error: null,
          });
        }
        return Promise.resolve({ data: adminAccess, error: null });
      });
      mockInvoke.mockResolvedValue({
        data: null,
        error: {
          status: 403,
          context: {
            status: 403,
            json: async () => ({ error: 'RAW_SERVER_DETAIL_FOR_403' }),
          },
        },
      });

      render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await user.click(await screen.findByRole('button', { name: 'Invite employee' }));
      await user.type(await screen.findByLabelText('Email'), 'user@example.com');
      await user.click(screen.getByRole('button', { name: 'Send invitation' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Unable to process invitation');
      expect(alert).not.toHaveTextContent('RAW_SERVER_DETAIL_FOR_403');
    });

    it('shows server message for 409 and wait message for 500', async () => {
      const user = userEvent.setup();
      mockGetSession.mockResolvedValue({ data: { session: makeSession({ userId: 'user-owner' }) } });
      mockRpc.mockImplementation((fn: string) => {
        if (fn === 'org_member_directory') {
          return Promise.resolve({
            data: [
              {
                membership_id: 'mem-1',
                user_id: 'user-owner',
                full_name: 'Owner Name',
                email: 'owner@example.com',
                role_key: 'owner',
                role_name: 'Owner',
                portal_type: 'admin',
                status: 'active',
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
            error: null,
          });
        }
        return Promise.resolve({ data: adminAccess, error: null });
      });
      mockInvoke.mockResolvedValueOnce({
        data: null,
        error: {
          status: 409,
          context: {
            status: 409,
            json: async () => ({ error: 'This user is already a member of the workspace.' }),
          },
        },
      });

      render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await user.click(await screen.findByRole('button', { name: 'Invite employee' }));
      await user.type(await screen.findByLabelText('Email'), 'member@example.com');
      await user.click(screen.getByRole('button', { name: 'Send invitation' }));

      const alert409 = await screen.findByRole('alert');
      expect(alert409).toHaveTextContent('This user is already a member of the workspace.');

      mockInvoke.mockResolvedValueOnce({
        data: null,
        error: {
          status: 500,
          context: {
            status: 500,
            json: async () => ({ error: 'RAW_500_STACK' }),
          },
        },
      });

      await user.click(screen.getByRole('button', { name: 'Send invitation' }));
      const alert500 = await screen.findByRole('alert');
      expect(alert500).toHaveTextContent('Please wait a minute and try again.');
      expect(alert500).not.toHaveTextContent('RAW_500_STACK');

      mockInvoke.mockRejectedValueOnce(new Error('Network offline'));
      await user.click(screen.getByRole('button', { name: 'Send invitation' }));
      const alertNetwork = await screen.findByRole('alert');
      expect(alertNetwork).toHaveTextContent('Unable to process invitation');
    });
  });
});

