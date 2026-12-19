import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '@/App';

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

  it('renders all 7 group headings in Super Admin portal', async () => {
    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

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
    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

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
    render(
      <MemoryRouter initialEntries={['/super-admin']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const toDarkBtn = await screen.findByRole('button', { name: 'Switch to dark mode' });
    expect(document.documentElement).not.toHaveClass('dark');

    await user.click(toDarkBtn);
    expect(document.documentElement).toHaveClass('dark');

    const toLightBtn = screen.getByRole('button', { name: 'Switch to light mode' });
    await user.click(toLightBtn);
    expect(document.documentElement).not.toHaveClass('dark');
  });
});
