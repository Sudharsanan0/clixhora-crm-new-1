import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '@/App';
import { DEMO_CONTACT_EMAIL } from '@/config/contact';
import { PRICING_PLANS, calculateYearlyTotals, formatInr } from '@/config/pricing';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
    },
    rpc: vi.fn(),
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Yajamaan CRM Public Marketing Website', () => {
  it('renders 4-card Monthly/Yearly INR pricing from config, hides Super Admin, marks unbuilt integrations Coming soon, and opens mailto demo modal with no fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    // Hero (lazy-loaded route)
    expect(
      await screen.findByRole('heading', {
        name: /your business\. your team\. everything connected\./i,
      }),
    ).toBeInTheDocument();

    // Super Admin and internal V1/V2/release labels must NOT appear on the public website
    expect(screen.queryByText(/super admin/i)).not.toBeInTheDocument();
    expect(document.querySelector('a[href="/super-admin/login"]')).not.toBeInTheDocument();
    expect(screen.queryByText(/\bV1\b|\bV2\b/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/first paid release|later release/i)).not.toBeInTheDocument();

    // Unbuilt integrations are honestly marked "Coming soon"
    const ecosystemSection = document.getElementById('ecosystem')!;
    expect(within(ecosystemSection).getByText(/integrations: coming soon/i)).toBeInTheDocument();
    for (const brandName of [
      'Google',
      'ChatGPT',
      'Meta',
      'Instagram',
      'WhatsApp',
      'Google Meet',
      'Claude AI',
      'Google Docs',
      'Gmail',
      'Vercel',
      'Resend',
      'Supabase',
      'Docker',
    ]) {
      expect(within(ecosystemSection).getByLabelText(brandName)).toBeInTheDocument();
    }

    const integrationsSection = document.getElementById('marketing-comms')!;
    expect(within(integrationsSection).getAllByText('Coming soon').length).toBeGreaterThanOrEqual(6);

    // Header: logo -> /, single direct Login link -> /login (no Login dropdown)
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: /yajamaan crm home/i })).toHaveAttribute(
      'href',
      '/',
    );
    expect(within(header).getByRole('link', { name: /^login$/i })).toHaveAttribute(
      'href',
      '/login',
    );
    expect(within(header).queryByRole('button', { name: /^login$/i })).not.toBeInTheDocument();
    expect(within(header).queryByText(/crm application/i)).not.toBeInTheDocument();

    // Mobile drawer also has direct Login link -> /login and no dropdown entries
    await user.click(within(header).getByRole('button', { name: /open navigation menu/i }));
    const loginLinks = within(header).getAllByRole('link', { name: /^login$/i });
    expect(loginLinks).toHaveLength(2);
    for (const link of loginLinks) {
      expect(link).toHaveAttribute('href', '/login');
    }
    await user.click(within(header).getByRole('button', { name: /close navigation menu/i }));

    // Trust strip & Comparison & Roadmap (no dates or Planned roadmap label)
    expect(screen.getByText('Built for growing businesses')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /why choose yajamaan\?/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /building yajamaan\./i })).toBeInTheDocument();
    expect(screen.queryByText(/planned roadmap/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/august 2026|april 2027/i)).not.toBeInTheDocument();

    // Pricing comes directly from src/config/pricing.ts
    const pricingSection = document.getElementById('pricing')!;
    expect(within(pricingSection).queryByText(/agency plan/i)).not.toBeInTheDocument();
    for (const plan of PRICING_PLANS) {
      if (plan.monthlyPriceInr !== undefined) {
        expect(within(pricingSection).getByText(formatInr(plan.monthlyPriceInr))).toBeInTheDocument();
      } else if (plan.customPriceLabel) {
        expect(within(pricingSection).getByText(plan.customPriceLabel)).toBeInTheDocument();
      }
    }

    // Switch to YEARLY (SAVE 15%): Monthly * 12 * 0.85
    const billingTabs = within(pricingSection).getByRole('tablist', {
      name: /billing frequency/i,
    });
    await user.click(within(billingTabs).getByRole('tab', { name: /yearly/i }));
    for (const plan of PRICING_PLANS) {
      if (plan.monthlyPriceInr !== undefined) {
        const totals = calculateYearlyTotals(plan.monthlyPriceInr);
        expect(within(pricingSection).getByText(formatInr(totals.yearlyInr))).toBeInTheDocument();
      }
    }

    // Footer links
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy-policy',
    );
    expect(within(footer).getByRole('link', { name: 'Terms and Conditions' })).toHaveAttribute(
      'href',
      '/terms',
    );
    expect(within(footer).getByRole('link', { name: 'Login to CRM' })).toHaveAttribute(
      'href',
      '/login',
    );

    // Demo request modal uses mailto: and never calls fetch
    await user.click(within(header).getByRole('button', { name: /request a demo/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/full name/i), 'Ajith');
    await user.type(within(dialog).getByLabelText(/work email/i), 'ajith@example.com');
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      /online demo booking is coming soon/i,
    );
    const contactLink = within(dialog).getByRole('link', { name: /contact us via email/i });
    expect(contactLink.getAttribute('href')).toContain(`mailto:${DEMO_CONTACT_EMAIL}`);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('switches Light and Dark mode immediately, persists to localStorage, and handles rapid toggles', async () => {
    window.localStorage.removeItem('yajamaan-crm-theme');
    document.documentElement.classList.remove('dark');

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppRoutes />
      </MemoryRouter>,
    );

    const header = await screen.findByRole('banner');
    const toggleToDark = within(header).getByRole('button', { name: 'Switch to dark mode' });
    expect(toggleToDark).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleToDark);
    expect(document.documentElement).toHaveClass('dark');
    expect(window.localStorage.getItem('yajamaan-crm-theme')).toBe('dark');

    const toggleToLight = within(header).getByRole('button', { name: 'Switch to light mode' });
    expect(toggleToLight).toHaveAttribute('aria-pressed', 'true');

    await user.click(toggleToLight);
    expect(document.documentElement).not.toHaveClass('dark');
    expect(window.localStorage.getItem('yajamaan-crm-theme')).toBe('light');
  });
});
