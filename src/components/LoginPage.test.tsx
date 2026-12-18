import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/App';
import { UnifiedLoginPage } from '@/pages/UnifiedLoginPage';

describe('Unified development login page', () => {
  it('renders three workspace options, updates form copy & preview link, and toggles password', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <UnifiedLoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to your Yajamaan workspace.')).toBeInTheDocument();
    expect(screen.getByText('Development Mode')).toBeInTheDocument();

    const radioGroup = screen.getByRole('radiogroup', { name: /workspace selection/i });
    const orgOption = within(radioGroup).getByRole('radio', { name: /organization admin/i });
    const empOption = within(radioGroup).getByRole('radio', { name: /employee portal/i });
    const superOption = within(radioGroup).getByRole('radio', { name: /super admin/i });

    expect(orgOption).toHaveAttribute('aria-checked', 'true');
    expect(within(superOption).getByText('Internal')).toBeInTheDocument();
    expect(
      screen.getByText('Manage your leads, clients, marketing and business operations.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /preview workspace \(organization admin\)/i }),
    ).toHaveAttribute('href', '/organization');

    await user.click(empOption);
    expect(empOption).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByText('Access your assigned leads, follow-ups, tasks and appointments.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /preview workspace \(employee portal\)/i }),
    ).toHaveAttribute('href', '/employee');

    await user.click(superOption);
    expect(superOption).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByText('Restricted access for internal platform administration.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /preview workspace \(super admin\)/i }),
    ).toHaveAttribute('href', '/super-admin');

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
    expect(screen.getByRole('status')).toHaveTextContent(
      /authentication is not connected yet \(development mode\)/i,
    );
  });

  it.each(['/organization/login', '/employee/login', '/super-admin/login'])(
    'redirects %s to the unified /login page',
    (legacyPath) => {
      render(
        <MemoryRouter initialEntries={[legacyPath]}>
          <AppRoutes />
        </MemoryRouter>,
      );

      expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
      expect(screen.getByRole('radiogroup', { name: /workspace selection/i })).toBeInTheDocument();
    },
  );
});
