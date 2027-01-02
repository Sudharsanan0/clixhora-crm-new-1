import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import {
  canAccessPath,
  SIGNUP_CHECK_EMAIL_MESSAGE,
  type PortalAccess,
} from '@/lib/auth-context';
import {
  ACTIVATE_INVITE_ERROR_MESSAGE,
  EXPIRED_INVITE_MESSAGE,
} from '@/pages/AcceptInvitePage';
import { WAIT_RETRY_MESSAGE } from '@/pages/EmployeesPage';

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
      id: overrides.userId ?? 'user-1',
      email: overrides.email ?? 'user@example.com',
      app_metadata: {},
      user_metadata: overrides.userMetadata ?? {},
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00Z',
      invited_at: overrides.invitedAt ?? undefined,
    },
  } as unknown as Session;
}

const adminAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    { id: 'org-1', name: 'Acme Realty', status: 'trialing', portal_type: 'admin', role_key: 'owner' },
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

const emptyAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [],
};

function setupDefaultFromMock() {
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
              {
                id: 'mem-2',
                user_id: 'user-emp',
                portal_type: 'employee',
                status: 'invited',
                role: { id: 'role-sales', key: 'sales_executive', name: 'Sales Executive' },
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
                { id: 'role-admin', key: 'admin', name: 'Admin' },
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
            data: [{ id: 'user-owner', full_name: 'Sudha Owner' }],
            error: null,
          }),
        }),
      };
    }

    return { select: () => ({ eq: async () => ({ data: [], error: null }) }) };
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  mockGetSession.mockResolvedValue({ data: { session: null }, error: null });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: mockUnsubscribe } },
  });
  mockSignUp.mockResolvedValue({ data: { user: null, session: null }, error: null });
  mockSignOut.mockResolvedValue({ error: null });
  mockUpdateUser.mockResolvedValue({ data: { user: makeSession().user }, error: null });
  mockRpc.mockResolvedValue({ data: emptyAccess, error: null });
  mockInvoke.mockResolvedValue({ data: { message: 'Invitation sent' }, error: null });
  setupDefaultFromMock();
});

describe('Stage 3B-2: Signup, Callback, Accept Invite, Employees, and 3B-1 QA fixes', () => {
  describe('Signup (/signup)', () => {
    it('requires consent checkbox before calling signUp', async () => {
      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/signup']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /start free trial/i });
      await user.type(screen.getByLabelText(/full name/i), 'Sudha Rao');
      await user.type(screen.getByLabelText(/work email/i), 'sudha@example.com');
      await user.type(screen.getByLabelText(/organization name/i), 'Acme Realty');
      await user.type(screen.getByLabelText(/^password$/i), 'strongpass1');
      await user.type(screen.getByLabelText(/confirm password/i), 'strongpass1');
      await user.click(screen.getByRole('button', { name: /start free trial/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(/agree to the terms/i);
      expect(mockSignUp).not.toHaveBeenCalled();
    });

    it('shows the same "Check your email" message regardless of whether signUp succeeds or errors', async () => {
      const user = userEvent.setup();

      const { unmount } = render(
        <MemoryRouter initialEntries={['/signup']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      await screen.findByRole('heading', { name: /start free trial/i });
      await user.type(screen.getByLabelText(/full name/i), 'Sudha Rao');
      await user.type(screen.getByLabelText(/work email/i), 'new@example.com');
      await user.type(screen.getByLabelText(/organization name/i), 'Acme Realty');
      await user.type(screen.getByLabelText(/^password$/i), 'strongpass1');
      await user.type(screen.getByLabelText(/confirm password/i), 'strongpass1');
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: /start free trial/i }));

      expect(await screen.findByRole('status')).toHaveTextContent(SIGNUP_CHECK_EMAIL_MESSAGE);
      expect(mockSignUp).toHaveBeenCalledWith({
        email: 'new@example.com',
        password: 'strongpass1',
        options: {
          data: {
            full_name: 'Sudha Rao',
            pending_org_name: 'Acme Realty',
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      unmount();

      mockSignUp.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: 'User already registered' },
      });

      render(
        <MemoryRouter initialEntries={['/signup']}>
          <AppRoutes />
        </MemoryRouter>,
      );
      await screen.findByRole('heading', { name: /start free trial/i });
      await user.type(screen.getByLabelText(/full name/i), 'Existing User');
      await user.type(screen.getByLabelText(/work email/i), 'exists@example.com');
      await user.type(screen.getByLabelText(/organization name/i), 'Acme Realty');
      await user.type(screen.getByLabelText(/^password$/i), 'strongpass1');
      await user.type(screen.getByLabelText(/confirm password/i), 'strongpass1');
      await user.click(screen.getByRole('checkbox'));
      await user.click(screen.getByRole('button', { name: /start free trial/i }));

      expect(await screen.findByRole('status')).toHaveTextContent(SIGNUP_CHECK_EMAIL_MESSAGE);
    });
  });

  describe('Auth callback (/auth/callback)', () => {
    it('creates organization exactly once even if callback runs twice', async () => {
      const pendingSession = makeSession({
        userId: 'user-once',
        userMetadata: { full_name: 'Sudha', pending_org_name: 'Once Org' },
      });
      mockGetSession.mockResolvedValue({ data: { session: pendingSession }, error: null });

      let created = false;
      mockRpc.mockImplementation(async (fn: string) => {
        if (fn === 'create_organization_with_owner') {
          created = true;
          return { data: 'org-new', error: null };
        }
        if (fn === 'my_portal_access') {
          return { data: created ? adminAccess : emptyAccess, error: null };
        }
        return { data: null, error: null };
      });

      const first = render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );
      expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
      first.unmount();

      render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );
      expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();

      const createCalls = mockRpc.mock.calls.filter(
        ([fn]) => fn === 'create_organization_with_owner',
      );
      expect(createCalls).toHaveLength(1);
      expect(createCalls[0][1]).toEqual({ p_name: 'Once Org' });
      expect(mockUpdateUser).toHaveBeenCalledWith({
        data: { pending_org_name: null },
      });
    });

    it('does not call create_organization_with_owner for an existing member', async () => {
      const existingMemberSession = makeSession({
        userId: 'user-existing',
        userMetadata: { pending_org_name: 'Ignored Org' },
      });
      mockGetSession.mockResolvedValue({
        data: { session: existingMemberSession },
        error: null,
      });
      mockRpc.mockImplementation(async (fn: string) => {
        if (fn === 'my_portal_access') {
          return { data: adminAccess, error: null };
        }
        return { data: null, error: null };
      });

      render(
        <MemoryRouter initialEntries={['/auth/callback']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
      const createCalls = mockRpc.mock.calls.filter(
        ([fn]) => fn === 'create_organization_with_owner',
      );
      expect(createCalls).toHaveLength(0);
    });

    it('shows friendly error page with link to /login for expired or invalid link', async () => {
      render(
        <MemoryRouter initialEntries={['/auth/callback#error=access_denied&error_code=otp_expired']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: /link expired or invalid/i })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /go to login/i })).toHaveAttribute('href', '/login');
    });
  });

  describe('Accept invite (/employee/accept-invite and /organization/accept-invite)', () => {
    it('prompts new invited user to set password, calls updateUser then activate_my_invitation', async () => {
      const invitedSession = makeSession({
        userId: 'user-new-invite',
        invitedAt: '2026-12-28T00:00:00Z',
      });
      mockGetSession.mockResolvedValue({ data: { session: invitedSession }, error: null });

      let activated = false;
      mockRpc.mockImplementation(async (fn: string) => {
        if (fn === 'activate_my_invitation') {
          activated = true;
          return { data: { activated_count: 1, organization_ids: ['org-1'] }, error: null };
        }
        if (fn === 'my_portal_access') {
          return { data: activated ? employeeAccess : emptyAccess, error: null };
        }
        return { data: null, error: null };
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/employee/accept-invite#type=invite']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: /set your password/i })).toBeInTheDocument();
      await user.type(screen.getByLabelText(/^password$/i), 'strongpass123');
      await user.type(screen.getByLabelText(/confirm password/i), 'strongpass123');
      await user.click(screen.getByRole('button', { name: /set password & join/i }));

      await waitFor(() =>
        expect(mockUpdateUser).toHaveBeenCalledWith({
          password: 'strongpass123',
          data: { password_set: true },
        }),
      );
      await waitFor(() =>
        expect(mockRpc).toHaveBeenCalledWith('activate_my_invitation'),
      );
      expect(await screen.findByLabelText('Employee Portal sidebar')).toBeInTheDocument();
    });

    it('skips password step for existing user signed in by magic link', async () => {
      const existingSession = makeSession({ userId: 'user-existing-invite' });
      mockGetSession.mockResolvedValue({ data: { session: existingSession }, error: null });

      let activated = false;
      mockRpc.mockImplementation(async (fn: string) => {
        if (fn === 'activate_my_invitation') {
          activated = true;
          return { data: { activated_count: 1, organization_ids: ['org-1'] }, error: null };
        }
        if (fn === 'my_portal_access') {
          return { data: activated ? adminAccess : emptyAccess, error: null };
        }
        return { data: null, error: null };
      });

      render(
        <MemoryRouter initialEntries={['/organization/accept-invite#type=magiclink']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
      expect(mockUpdateUser).not.toHaveBeenCalled();
      expect(mockRpc).toHaveBeenCalledWith('activate_my_invitation');
    });

    it('shows a safe message when activate_my_invitation fails', async () => {
      const existingSession = makeSession({ userId: 'user-fail-activate' });
      mockGetSession.mockResolvedValue({ data: { session: existingSession }, error: null });
      mockRpc.mockImplementation(async (fn: string) => {
        if (fn === 'activate_my_invitation') {
          return { data: null, error: { message: 'Internal Postgres failure details' } };
        }
        if (fn === 'my_portal_access') {
          return { data: emptyAccess, error: null };
        }
        return { data: null, error: null };
      });

      render(
        <MemoryRouter initialEntries={['/employee/accept-invite#type=magiclink']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(ACTIVATE_INVITE_ERROR_MESSAGE);
      expect(alert).not.toHaveTextContent(/postgres/i);
    });

    it('shows expired invitation message on expired link', async () => {
      render(
        <MemoryRouter initialEntries={['/employee/accept-invite#error=access_denied&error_code=otp_expired']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(EXPIRED_INVITE_MESSAGE);
    });
  });

  describe('Employees page (/organization/employees)', () => {
    it('redirects employees away from /organization/employees', async () => {
      mockGetSession.mockResolvedValue({ data: { session: makeSession() }, error: null });
      mockRpc.mockResolvedValue({ data: employeeAccess, error: null });

      render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByLabelText('Employee Portal sidebar')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /invite employee/i })).not.toBeInTheDocument();
    });

    it('never offers owner role, sends exact invite-employee payload, and shows wait message on 429', async () => {
      mockGetSession.mockResolvedValue({ data: { session: makeSession() }, error: null });
      mockRpc.mockImplementation(async (fn: string) => {
        if (fn === 'org_member_directory') {
          return {
            data: [
              {
                membership_id: 'mem-1',
                user_id: 'user-owner',
                full_name: 'Sudha Owner',
                email: 'owner@example.com',
                role_key: 'owner',
                role_name: 'Owner',
                portal_type: 'admin',
                status: 'active',
                created_at: '2026-12-01T00:00:00Z',
              },
              {
                membership_id: 'mem-2',
                user_id: 'user-emp',
                full_name: null,
                email: 'invited@example.com',
                role_key: 'sales_executive',
                role_name: 'Sales Executive',
                portal_type: 'employee',
                status: 'invited',
                created_at: '2026-12-02T00:00:00Z',
              },
            ],
            error: null,
          };
        }
        return { data: adminAccess, error: null };
      });

      const user = userEvent.setup();
      render(
        <MemoryRouter initialEntries={['/organization/employees']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: 'Employees' })).toBeInTheDocument();
      expect(await screen.findByText('Sudha Owner')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /invite employee/i }));
      const dialog = screen.getByRole('dialog');
      const roleSelect = within(dialog).getByLabelText(/role/i);
      const optionTexts = within(roleSelect)
        .getAllByRole('option')
        .map((opt) => opt.textContent);
      expect(optionTexts).not.toContain('Owner');
      expect(optionTexts).toContain('Admin');
      expect(optionTexts).toContain('Sales Executive');

      await user.type(within(dialog).getByLabelText(/email/i), 'NewHire@Example.com');
      await user.selectOptions(roleSelect, 'sales_executive');
      await user.click(within(dialog).getByRole('button', { name: /send invitation/i }));

      await waitFor(() =>
        expect(mockInvoke).toHaveBeenCalledWith('invite-employee', {
          body: {
            organizationId: 'org-1',
            email: 'newhire@example.com',
            roleKey: 'sales_executive',
            portalType: 'employee',
          },
        }),
      );
      expect(await screen.findByRole('status')).toHaveTextContent('Invitation sent');

      // 429 error -> wait message
      mockInvoke.mockResolvedValue({
        data: null,
        error: {
          context: {
            status: 429,
            json: async () => ({ error: 'Too many requests' }),
          },
        },
      });

      await user.click(screen.getByRole('button', { name: /invite employee/i }));
      const dialog2 = screen.getByRole('dialog');
      await user.type(within(dialog2).getByLabelText(/email/i), 'rate@example.com');
      await user.click(within(dialog2).getByRole('button', { name: /send invitation/i }));

      expect(await within(dialog2).findByRole('alert')).toHaveTextContent(WAIT_RETRY_MESSAGE);
    });
  });

  describe('3B-1 QA findings B-1, B-2, B-3', () => {
    it('B-1: canAccessPath enforces strict path boundaries', () => {
      expect(canAccessPath(adminAccess, '/organization')).toBe(true);
      expect(canAccessPath(adminAccess, '/organization/employees')).toBe(true);
      expect(canAccessPath(adminAccess, '/organizationX')).toBe(false);
      expect(canAccessPath(adminAccess, '/organization-fake/leads')).toBe(false);

      expect(canAccessPath(employeeAccess, '/employee')).toBe(true);
      expect(canAccessPath(employeeAccess, '/employee/leads')).toBe(true);
      expect(canAccessPath(employeeAccess, '/employeeX')).toBe(false);
      expect(canAccessPath(employeeAccess, '/employee-admin')).toBe(false);
    });

    it('B-2: /reset-password detects invalid or expired link immediately on load', async () => {
      render(
        <MemoryRouter initialEntries={['/reset-password#error=access_denied&error_code=otp_expired']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(/invalid or may have expired/i);
      expect(within(alert).getByRole('link', { name: /request a new reset link/i })).toHaveAttribute(
        'href',
        '/forgot-password',
      );
    });

    it('B-3: fetches my_portal_access only once on start-up even when onAuthStateChange fires INITIAL_SESSION', async () => {
      const session = makeSession({ userId: 'user-startup' });
      mockGetSession.mockResolvedValue({ data: { session }, error: null });
      mockRpc.mockResolvedValue({ data: adminAccess, error: null });

      mockOnAuthStateChange.mockImplementation(
        (callback: (event: string, nextSession: Session | null) => void) => {
          callback('INITIAL_SESSION', session);
          return { data: { subscription: { unsubscribe: mockUnsubscribe } } };
        },
      );

      render(
        <MemoryRouter initialEntries={['/organization']}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();
      const portalAccessCalls = mockRpc.mock.calls.filter(([fn]) => fn === 'my_portal_access');
      expect(portalAccessCalls).toHaveLength(1);
    });
  });
});

