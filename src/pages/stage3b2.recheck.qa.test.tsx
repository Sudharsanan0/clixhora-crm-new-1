import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import { canAccessPath, type PortalAccess } from '@/lib/auth-context';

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
} = {}): Session {
  return {
    access_token: 'test-token',
    refresh_token: 'test-refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: overrides.userId ?? 'recheck-user-1',
      email: overrides.email ?? 'recheck@example.com',
      app_metadata: {},
      user_metadata: overrides.userMetadata ?? {},
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00Z',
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
      id: 'org-rc-1',
      name: 'Recheck Realty',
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
      id: 'org-rc-1',
      name: 'Recheck Realty',
      status: 'active',
      portal_type: 'employee',
      role_key: 'sales_executive',
    },
  ],
};

function setupFromMock() {
  mockFrom.mockImplementation((table: string) => {
    if (table === 'organization_memberships') {
      return {
        select: () => ({
          eq: async () => ({
            data: [
              {
                id: 'mem-1',
                user_id: 'user-owner',
                portal_type: 'admin',
                status: 'active',
                role: { id: 'role-owner', key: 'owner', name: 'Owner' },
              },
            ],
            error: null,
          }),
        }),
      };
    }
    if (table === 'roles') {
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({
              data: [
                { id: 'role-owner', key: 'owner', name: 'Owner' },
                { id: 'role-sales', key: 'sales_executive', name: 'Sales Executive' },
              ],
              error: null,
            }),
          }),
        }),
      };
    }
    if (table === 'profiles') {
      return {
        select: () => ({
          in: async () => ({
            data: [{ id: 'user-owner', full_name: 'Owner Name' }],
            error: null,
          }),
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

describe('Stage 3B-2 Re-check Adversarial Suite (B-5, B-6, B-7)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: mockUnsubscribe } },
    });
    mockUpdateUser.mockResolvedValue({ data: { user: {} }, error: null });
    setupFromMock();
  });

  describe('B-5 adversarial: parseInvokeError allowlist', () => {
    it('blocks raw server text for 400, 401, 403, 502, 503, and network errors while allowing 409 and 429/500 wait message', async () => {
      const user = userEvent.setup();
      mockGetSession.mockResolvedValue({
        data: { session: makeSession({ userId: 'user-owner' }) },
      });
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
      await user.type(await screen.findByLabelText('Email'), 'target@example.com');
      const submitBtn = screen.getByRole('button', { name: 'Send invitation' });

      for (const status of [400, 401, 403, 502, 503]) {
        const leak = `INTERNAL_LEAK_${status}`;
        mockInvoke.mockResolvedValueOnce({
          data: null,
          error: {
            status,
            context: {
              status,
              json: async () => ({ error: leak }),
            },
          },
        });

        await user.click(submitBtn);
        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent('Unable to process invitation');
        expect(alert).not.toHaveTextContent(leak);
      }

      // 429 and 500 -> wait message without raw leak
      for (const status of [429, 500]) {
        const leak = `INTERNAL_LEAK_${status}`;
        mockInvoke.mockResolvedValueOnce({
          data: null,
          error: {
            status,
            context: {
              status,
              json: async () => ({ error: leak }),
            },
          },
        });

        await user.click(submitBtn);
        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent('Please wait a minute and try again.');
        expect(alert).not.toHaveTextContent(leak);
      }

      // 409 -> allowed to display server message
      mockInvoke.mockResolvedValueOnce({
        data: null,
        error: {
          status: 409,
          context: {
            status: 409,
            json: async () => ({ error: 'Already a member of this workspace.' }),
          },
        },
      });
      await user.click(submitBtn);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Already a member of this workspace.',
      );

      // 409 with empty body -> safe fallback
      mockInvoke.mockResolvedValueOnce({
        data: null,
        error: {
          status: 409,
          context: {
            status: 409,
            json: async () => ({ error: '   ' }),
          },
        },
      });
      await user.click(submitBtn);
      expect(await screen.findByRole('alert')).toHaveTextContent('Unable to process invitation');

      // Unknown network error
      mockInvoke.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      await user.click(submitBtn);
      const networkAlert = await screen.findByRole('alert');
      expect(networkAlert).toHaveTextContent('Unable to process invitation');
      expect(networkAlert).not.toHaveTextContent('Failed to fetch');
    });
  });

  describe('B-6 adversarial: canAccessPath traversal & encoding', () => {
    it('rejects all traversal segments, backslashes, and encoded variants for admin and employee', () => {
      const dangerousPaths = [
        '/organization/..',
        '/organization/../employee',
        '/organization/foo/../../employee',
        '/employee/../organization',
        '/organization\\foo',
        '/employee\\..\\organization',
        '/organization/%2e%2e/employee',
        '/organization/%2E%2e/employee',
        '/organization/%2e%2E/employee',
        '/organization/%2E%2E/employee',
        '/organization%2femployees',
        '/organization%2Femployees',
        '/organization%5cemployees',
        '/organization%5Cemployees',
      ];

      for (const path of dangerousPaths) {
        expect(canAccessPath(adminAccess, path), `admin should reject ${path}`).toBe(false);
        expect(canAccessPath(employeeAccess, path), `employee should reject ${path}`).toBe(false);
      }

      // Valid paths (including non-traversal double dots inside a segment) remain allowed
      expect(canAccessPath(adminAccess, '/organization')).toBe(true);
      expect(canAccessPath(adminAccess, '/organization/a..b')).toBe(true);
      expect(canAccessPath(employeeAccess, '/employee/leads')).toBe(true);
    });
  });

  describe('B-7 adversarial: localStorage lock edge cases', () => {
    it('treats malformed JSON and legacy un-timestamped "creating" locks as stale and creates once', async () => {
      const cases = [
        { userId: 'recheck-malformed', raw: '{not-valid-json' },
        { userId: 'recheck-legacy-creating', raw: 'creating' },
      ];

      for (const { userId, raw } of cases) {
        vi.clearAllMocks();
        window.localStorage.clear();
        window.localStorage.setItem(`yajamaan-org-provision:${userId}`, raw);

        let created = false;
        mockGetSession.mockResolvedValue({
          data: {
            session: makeSession({
              userId,
              userMetadata: { pending_org_name: 'Recovery Org' },
            }),
          },
        });
        mockRpc.mockImplementation((fn: string) => {
          if (fn === 'my_portal_access') {
            return Promise.resolve({ data: created ? adminAccess : emptyAccess, error: null });
          }
          if (fn === 'create_organization_with_owner') {
            created = true;
            return Promise.resolve({ data: { organization_id: 'org-rc-1' }, error: null });
          }
          return Promise.resolve({ data: null, error: null });
        });

        const view = render(
          <MemoryRouter initialEntries={['/auth/callback']}>
            <AppRoutes />
          </MemoryRouter>,
        );

        expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
        const createCalls = mockRpc.mock.calls.filter(
          (call) => call[0] === 'create_organization_with_owner',
        );
        expect(createCalls).toHaveLength(1);
        view.unmount();
      }
    });

    it('never redirects to /no-workspace-access after exhausting all 5 polls under a fresh lock', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        const userId = 'recheck-exhaust-lock';
        window.localStorage.setItem(
          `yajamaan-org-provision:${userId}`,
          JSON.stringify({ state: 'creating', at: Date.now() }),
        );

        let accessChecks = 0;
        mockGetSession.mockResolvedValue({
          data: {
            session: makeSession({
              userId,
              userMetadata: { pending_org_name: 'Still Pending Corp' },
            }),
          },
        });
        mockRpc.mockImplementation((fn: string) => {
          if (fn === 'my_portal_access') {
            accessChecks += 1;
            return Promise.resolve({ data: emptyAccess, error: null });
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

        for (let i = 0; i < 5; i += 1) {
          await vi.advanceTimersByTimeAsync(2_000);
        }

        await waitFor(() => {
          expect(accessChecks).toBe(7); // 1 AuthProvider init + 1 callback check + 5 polls
        });
        expect(
          screen.getByText('Still setting up. Tap Refresh in a moment.'),
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
        expect(screen.queryByText(/no workspace access/i)).not.toBeInTheDocument();

        const createCalls = mockRpc.mock.calls.filter(
          (call) => call[0] === 'create_organization_with_owner',
        );
        expect(createCalls).toHaveLength(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it('does not call create_organization_with_owner when a JSON "done" lock exists', async () => {
      const userId = 'recheck-done-lock';
      window.localStorage.setItem(
        `yajamaan-org-provision:${userId}`,
        JSON.stringify({ state: 'done', at: Date.now() }),
      );

      mockGetSession.mockResolvedValue({
        data: {
          session: makeSession({
            userId,
            userMetadata: { pending_org_name: 'Already Done Corp' },
          }),
        },
      });
      mockRpc.mockResolvedValue({ data: emptyAccess, error: null });

      render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('my_portal_access');
      });
      const createCalls = mockRpc.mock.calls.filter(
        (call) => call[0] === 'create_organization_with_owner',
      );
      expect(createCalls).toHaveLength(0);
    });
  });
});
