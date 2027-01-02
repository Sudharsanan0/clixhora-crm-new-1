import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextValue, type PortalAccess } from '@/lib/auth-context';
import {
  EmployeesPage,
  FORBIDDEN_MEMBERS_MESSAGE,
  UNABLE_TO_LOAD_MEMBERS_MESSAGE,
} from '@/pages/EmployeesPage';

const mockRpc = vi.fn();
const mockFrom = vi.fn();
const mockInvoke = vi.fn();

vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: (...args: unknown[]) => mockFrom(...args),
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

const adminAccess: PortalAccess = {
  is_platform_user: false,
  organizations: [
    {
      id: 'org-123',
      name: 'Clixhora Realty',
      status: 'active',
      portal_type: 'admin',
      role_key: 'owner',
    },
  ],
};

function renderEmployeesPage() {
  const authValue: AuthContextValue = {
    session: null,
    user: null,
    portalAccess: adminAccess,
    loading: false,
    accessLoading: false,
    signIn: vi.fn(),
    signOut: vi.fn(),
    refreshPortalAccess: vi.fn(),
  };

  return render(
    <AuthContext.Provider value={authValue}>
      <EmployeesPage />
    </AuthContext.Provider>,
  );
}

const defaultRoles = [
  { id: 'role-owner', key: 'owner', name: 'Owner' },
  { id: 'role-admin', key: 'admin', name: 'Admin' },
  { id: 'role-sales', key: 'sales_executive', name: 'Sales Executive' },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockFrom.mockImplementation((table: string) => {
    if (table === 'roles') {
      return {
        select: () => ({
          eq: () => ({
            order: async () => ({ data: defaultRoles, error: null }),
          }),
        }),
      };
    }
    throw new Error(`Unexpected table query: ${table}`);
  });
  mockInvoke.mockResolvedValue({ data: { message: 'Invitation sent' }, error: null });
});

describe('EmployeesPage (org_member_directory RPC)', () => {
  it('calls org_member_directory with current p_org and renders emails, fallback names, and status badges', async () => {
    mockRpc.mockResolvedValueOnce({
      data: [
        {
          membership_id: 'mem-1',
          user_id: 'user-1',
          full_name: 'Sudha Owner',
          email: 'sudha@clixhora.test',
          role_key: 'owner',
          role_name: 'Owner',
          portal_type: 'admin',
          status: 'active',
          created_at: '2026-12-01T00:00:00Z',
        },
        {
          membership_id: 'mem-2',
          user_id: 'user-2',
          full_name: '   ',
          email: 'invited@clixhora.test',
          role_key: 'sales_executive',
          role_name: 'Sales Executive',
          portal_type: 'employee',
          status: 'invited',
          created_at: '2026-12-02T00:00:00Z',
        },
        {
          membership_id: 'mem-3',
          user_id: 'user-3',
          full_name: null,
          email: 'former@clixhora.test',
          role_key: 'sales_executive',
          role_name: 'Sales Executive',
          portal_type: 'employee',
          status: 'deactivated',
          created_at: '2026-12-03T00:00:00Z',
        },
      ],
      error: null,
    });

    renderEmployeesPage();

    expect(await screen.findByText('Sudha Owner')).toBeInTheDocument();
    expect(mockRpc).toHaveBeenCalledWith('org_member_directory', { p_org: 'org-123' });

    const table = screen.getByRole('table');
    expect(within(table).getByText('sudha@clixhora.test')).toBeInTheDocument();
    // Empty/null full_name falls back to email in the Name column.
    expect(within(table).getAllByText('invited@clixhora.test')).toHaveLength(2);
    expect(within(table).getAllByText('former@clixhora.test')).toHaveLength(2);

    expect(within(table).getByText('active')).toBeInTheDocument();
    expect(within(table).getByText('invited')).toBeInTheDocument();
    expect(within(table).getByText('deactivated')).toBeInTheDocument();
    expect(
      screen.queryByText(/email addresses are not exposed/i),
    ).not.toBeInTheDocument();
  });

  it('shows safe forbidden message for 42501 and never raw error text', async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { code: '42501', message: 'INTERNAL_FORBIDDEN_DETAIL' },
    });

    renderEmployeesPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(FORBIDDEN_MEMBERS_MESSAGE);
    expect(alert).not.toHaveTextContent('INTERNAL_FORBIDDEN_DETAIL');
  });

  it('shows safe generic message for non-42501 errors and never raw error text', async () => {
    mockRpc.mockResolvedValueOnce({
      data: null,
      error: { code: 'XX000', message: 'INTERNAL_POSTGRES_STACK' },
    });

    renderEmployeesPage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(UNABLE_TO_LOAD_MEMBERS_MESSAGE);
    expect(alert).not.toHaveTextContent('INTERNAL_POSTGRES_STACK');
  });

  it('reloads the member directory after a successful invite', async () => {
    const user = userEvent.setup();
    mockRpc
      .mockResolvedValueOnce({
        data: [
          {
            membership_id: 'mem-1',
            user_id: 'user-1',
            full_name: 'Sudha Owner',
            email: 'sudha@clixhora.test',
            role_key: 'owner',
            role_name: 'Owner',
            portal_type: 'admin',
            status: 'active',
            created_at: '2026-12-01T00:00:00Z',
          },
        ],
        error: null,
      })
      .mockResolvedValueOnce({
        data: [
          {
            membership_id: 'mem-1',
            user_id: 'user-1',
            full_name: 'Sudha Owner',
            email: 'sudha@clixhora.test',
            role_key: 'owner',
            role_name: 'Owner',
            portal_type: 'admin',
            status: 'active',
            created_at: '2026-12-01T00:00:00Z',
          },
          {
            membership_id: 'mem-2',
            user_id: 'user-2',
            full_name: null,
            email: 'newhire@clixhora.test',
            role_key: 'sales_executive',
            role_name: 'Sales Executive',
            portal_type: 'employee',
            status: 'invited',
            created_at: '2026-12-02T00:00:00Z',
          },
        ],
        error: null,
      });

    renderEmployeesPage();

    expect(await screen.findByText('Sudha Owner')).toBeInTheDocument();
    expect(mockRpc).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /invite employee/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/email/i), 'newhire@clixhora.test');
    await user.selectOptions(within(dialog).getByLabelText(/role/i), 'sales_executive');
    await user.click(within(dialog).getByRole('button', { name: /send invitation/i }));

    await waitFor(() => expect(mockRpc).toHaveBeenCalledTimes(2));
    expect(mockRpc).toHaveBeenLastCalledWith('org_member_directory', { p_org: 'org-123' });
    expect(await screen.findByRole('status')).toHaveTextContent('Invitation sent');
    expect(screen.getAllByText('newhire@clixhora.test')).toHaveLength(2);
  });

  it('renders malicious names and emails as plain text', async () => {
    const maliciousName = `<script>window.__empXss=1</script><img src=x onerror=alert(1)>`;
    const maliciousEmail = `"><script>window.__emailXss=1</script>@example.com`;

    mockRpc.mockResolvedValueOnce({
      data: [
        {
          membership_id: 'mem-xss',
          user_id: 'user-xss',
          full_name: maliciousName,
          email: maliciousEmail,
          role_key: 'owner',
          role_name: 'Owner',
          portal_type: 'admin',
          status: 'active',
          created_at: '2026-12-01T00:00:00Z',
        },
      ],
      error: null,
    });

    const { container } = renderEmployeesPage();

    expect(await screen.findByText(maliciousName)).toBeInTheDocument();
    expect(screen.getByText(maliciousEmail)).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img[src="x"]')).toBeNull();
    expect((window as unknown as { __empXss?: number }).__empXss).toBeUndefined();
    expect((window as unknown as { __emailXss?: number }).__emailXss).toBeUndefined();
  });
});
