import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { EmployeeLoginPage } from '@/pages/EmployeeLoginPage';
import { OrganizationLoginPage } from '@/pages/OrganizationLoginPage';
import { SuperAdminLoginPage } from '@/pages/SuperAdminLoginPage';

describe('Stage 1 login pages', () => {
  it('renders accessible labels and shows not-connected state on submit for Super Admin', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <SuperAdminLoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Super Admin Login' })).toBeInTheDocument();
    expect(screen.getByLabelText(/work email/i)).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText(/password/i)).toHaveAttribute('type', 'password');
    expect(screen.queryByRole('link', { name: /sign up/i })).not.toBeInTheDocument();
    expect(screen.getByText(/mfa required/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByRole('status')).toHaveTextContent(
      /sign in is not connected yet \(stage 3\)/i,
    );
  });

  it('renders Organization Admin login with Stage 3 notice and preview link', () => {
    render(
      <MemoryRouter>
        <OrganizationLoginPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { name: 'Organization Admin Login' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /preview organization admin layout/i }),
    ).toHaveAttribute('href', '/organization');
  });

  it('renders Employee login as invite-only with no Sign up link', () => {
    render(
      <MemoryRouter>
        <EmployeeLoginPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Employee Login' })).toBeInTheDocument();
    expect(screen.getByText(/invite-only access/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /sign up/i })).not.toBeInTheDocument();
  });
});
