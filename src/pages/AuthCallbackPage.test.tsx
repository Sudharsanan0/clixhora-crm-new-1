import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import type { PortalAccess } from '@/lib/auth-context';

const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockRpc = vi.fn();
const mockUpdateUser = vi.fn();
const mockUnsubscribe = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    },
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: vi.fn(() => ({
      select: () => ({
        eq: async () => ({ data: [], error: null }),
      }),
    })),
    functions: {
      invoke: vi.fn(),
    },
  },
}));

function makeSession(userId: string): Session {
  return {
    access_token: 'test-token',
    refresh_token: 'test-refresh',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: userId,
      email: 'callback@example.com',
      app_metadata: {},
      user_metadata: { pending_org_name: 'Fresh Lock Workspace' },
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
      id: 'org-fresh-1',
      name: 'Fresh Lock Workspace',
      status: 'trialing',
      portal_type: 'admin',
      role_key: 'owner',
    },
  ],
};

describe('AuthCallbackPage fresh lock Refresh follow-up (QA 3B-2 B-7)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: mockUnsubscribe } },
    });
    mockUpdateUser.mockResolvedValue({ data: { user: {} }, error: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows Refresh message and button after 5 access checks under a fresh lock, and re-checks on click', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const userId = 'user-fresh-lock-refresh';
    window.localStorage.setItem(
      `yajamaan-org-provision:${userId}`,
      JSON.stringify({ state: 'creating', at: Date.now() }),
    );

    let accessChecks = 0;
    let orgReady = false;
    mockGetSession.mockResolvedValue({
      data: { session: makeSession(userId) },
      error: null,
    });
    mockRpc.mockImplementation((fn: string) => {
      if (fn === 'my_portal_access') {
        accessChecks += 1;
        return Promise.resolve({
          data: orgReady ? adminAccess : emptyAccess,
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

    for (let i = 0; i < 5; i += 1) {
      await vi.advanceTimersByTimeAsync(2_000);
    }

    await waitFor(() => {
      expect(accessChecks).toBe(7); // 1 AuthProvider init + 1 callback check + 5 polls
    });

    expect(
      await screen.findByText('Still setting up. Tap Refresh in a moment.'),
    ).toBeInTheDocument();
    const refreshButton = screen.getByRole('button', { name: 'Refresh' });
    expect(refreshButton).toBeInTheDocument();
    expect(screen.queryByText(/no workspace access/i)).not.toBeInTheDocument();

    // First Refresh click while still empty and lock is fresh: never redirects to /no-workspace-access.
    await user.click(refreshButton);
    await waitFor(() => {
      expect(accessChecks).toBe(8);
    });
    expect(
      screen.getByText('Still setting up. Tap Refresh in a moment.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/no workspace access/i)).not.toBeInTheDocument();

    // Second Refresh click once workspace is ready: navigates into the org portal.
    orgReady = true;
    await user.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(await screen.findByLabelText('Organization Admin sidebar')).toBeInTheDocument();

    const createCalls = mockRpc.mock.calls.filter(
      ([fn]) => fn === 'create_organization_with_owner',
    );
    expect(createCalls).toHaveLength(0);
  });
});
