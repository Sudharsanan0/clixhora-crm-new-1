import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { AppRoutes } from '@/App';
import { AuthProvider } from '@/lib/auth';
import { ThemeProvider } from '@/lib/theme';
import { SuperAdminLayout } from '@/layouts/SuperAdminLayout';

const mockGetSession = vi.fn();
const mockOnAuthStateChange = vi.fn();
const mockSignOut = vi.fn();
const mockRpc = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
      signOut: (...args: unknown[]) => mockSignOut(...args),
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

beforeEach(() => {
  vi.clearAllMocks();
  mockGetSession.mockResolvedValue({ data: { session: fakeSession }, error: null });
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
  mockSignOut.mockResolvedValue({ error: null });
  mockRpc.mockResolvedValue({
    data: {
      is_platform_user: false,
      organizations: [
        {
          id: 'org-1',
          name: 'Acme Realty',
          status: 'active',
          portal_type: 'admin',
          role_key: 'owner',
        },
        {
          id: 'org-2',
          name: 'Bright Homes',
          status: 'active',
          portal_type: 'employee',
          role_key: 'sales_executive',
        },
      ],
    },
    error: null,
  });
});

function renderSuperAdminLayout() {
  return render(
    <MemoryRouter initialEntries={['/super-admin']}>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/super-admin/*" element={<SuperAdminLayout />}>
              <Route index element={<div>Super Admin content</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe('Portal layouts and routing', () => {
  it('highlights the active menu item and hides Agency Management in Organization portal', async () => {
    render(
      <MemoryRouter initialEntries={['/organization/leads']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const sidebar = await screen.findByLabelText('Organization Admin sidebar');
    expect(within(sidebar).getByText('Workspace')).toBeInTheDocument();
    expect(within(sidebar).queryByText('Agency Management')).not.toBeInTheDocument();

    const activeLink = within(sidebar).getByRole('link', { name: 'Leads' });
    expect(activeLink).toHaveAttribute('aria-current', 'page');

    const dashboardLink = within(sidebar).getByRole('link', { name: 'Dashboard' });
    expect(dashboardLink).not.toHaveAttribute('aria-current', 'page');
  });

  it('calls supabase.auth.signOut when clicking Logout in the portal sidebar', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/organization']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const sidebar = await screen.findByLabelText('Organization Admin sidebar');
    await user.click(within(sidebar).getByRole('button', { name: 'Logout' }));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
  });

  it('renders all 7 group headings in Super Admin layout', async () => {
    renderSuperAdminLayout();

    const sidebar = await screen.findByLabelText('Super Admin sidebar');
    for (const heading of [
      'Platform Overview',
      'SaaS Management',
      'Module Control Center',
      'AI Management',
      'Integrations',
      'System Administration',
      'Account',
    ]) {
      expect(within(sidebar).getByText(heading)).toBeInTheDocument();
    }
  });

  it('opens and closes the mobile navigation drawer from the Employee bottom bar More button', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/employee/follow-ups']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const bottomBar = await screen.findByLabelText('Employee mobile navigation');
    expect(within(bottomBar).getByRole('link', { name: 'Today' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await user.click(within(bottomBar).getByRole('button', { name: 'More' }));
    const drawer = screen.getByLabelText('Employee Portal mobile drawer');
    expect(within(drawer).getByText('Productivity')).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: 'Close navigation menu' }));
    expect(screen.queryByLabelText('Employee Portal mobile drawer')).not.toBeInTheDocument();
  });

  it('gives desktop sidebar and main dashboard separate scroll containers', async () => {
    renderSuperAdminLayout();

    const sidebar = await screen.findByLabelText('Super Admin sidebar');
    const sidebarNav = within(sidebar).getByRole('navigation', {
      name: 'Super Admin navigation',
    });
    const main = screen.getByRole('main');

    expect(sidebarNav).toHaveClass('overflow-y-auto');
    expect(main).toHaveClass('md:overflow-y-auto');
  });

  it('toggles between light mode and dark mode from the portal header', async () => {
    const user = userEvent.setup();
    renderSuperAdminLayout();

    const toDarkBtn = await screen.findByRole('button', { name: 'Switch to dark mode' });
    expect(document.documentElement).not.toHaveClass('dark');

    await user.click(toDarkBtn);
    expect(document.documentElement).toHaveClass('dark');

    const toLightBtn = screen.getByRole('button', { name: 'Switch to light mode' });
    await user.click(toLightBtn);
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
