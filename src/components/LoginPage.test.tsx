import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { UnifiedLoginPage } from '@/pages/UnifiedLoginPage';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Unified customer login page', () => {
  it('shows exactly 2 workspace options, contains no Super Admin text/link, updates copy, and toggles password', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <UnifiedLoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to your Yajamaan CRM workspace.')).toBeInTheDocument();

    // No Super Admin text or link on /login
    expect(screen.queryByText(/super admin/i)).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/super-admin/login"]')).not.toBeInTheDocument();

    // Exactly 2 workspace options
    const radioGroup = screen.getByRole('radiogroup', { name: /workspace selection/i });
    const radios = within(radioGroup).getAllByRole('radio');
    expect(radios).toHaveLength(2);

    const orgOption = within(radioGroup).getByRole('radio', { name: /organization admin/i });
    const empOption = within(radioGroup).getByRole('radio', { name: /employee portal/i });

    expect(orgOption).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByText('Manage your leads, clients, marketing and business operations.'),
    ).toBeInTheDocument();

    await user.click(empOption);
    expect(empOption).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByText('Access your assigned leads, follow-ups, tasks and appointments.'),
    ).toBeInTheDocument();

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

    await user.click(screen.getByRole('button', { name: /continue to workspace/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/authentication is not connected yet/i);
  });

  it('hides Development Mode badge, banner, and Preview Workspace button when import.meta.env.DEV is false', async () => {
    vi.stubEnv('DEV', false);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <UnifiedLoginPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/development mode/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /preview workspace/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /continue to workspace/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/authentication is not connected yet/i);
    expect(screen.getByRole('status')).not.toHaveTextContent(/development mode|preview workspace/i);
  });

  it('shows Preview Workspace links only to /organization and /employee when DEV is true, never /super-admin', async () => {
    vi.stubEnv('DEV', true);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <UnifiedLoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Development Mode')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /preview workspace \(organization admin\)/i }),
    ).toHaveAttribute('href', '/organization');
    expect(document.querySelector('a[href^="/super-admin"]')).not.toBeInTheDocument();

    const radioGroup = screen.getByRole('radiogroup', { name: /workspace selection/i });
    await user.click(within(radioGroup).getByRole('radio', { name: /employee portal/i }));
    expect(
      screen.getByRole('link', { name: /preview workspace \(employee portal\)/i }),
    ).toHaveAttribute('href', '/employee');
    expect(document.querySelector('a[href^="/super-admin"]')).not.toBeInTheDocument();
  });

  it.each(['/organization/login', '/employee/login'])(
    'redirects %s to the unified /login page',
    async (legacyPath) => {
      render(
        <MemoryRouter initialEntries={[legacyPath]}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
      const radioGroup = screen.getByRole('radiogroup', { name: /workspace selection/i });
      expect(within(radioGroup).getAllByRole('radio')).toHaveLength(2);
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
