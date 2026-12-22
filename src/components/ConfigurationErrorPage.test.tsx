import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConfigurationErrorPage } from '@/components/ConfigurationErrorPage';

describe('ConfigurationErrorPage', () => {
  it('renders a clear Configuration error message when required env vars are missing', () => {
    render(
      <ConfigurationErrorPage message="Missing required Supabase environment variable(s): VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY." />,
    );

    expect(screen.getByRole('heading', { name: 'Configuration error' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Missing required Supabase environment variable\(s\): VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY\./,
    );
  });

  it('renders a fallback message when no specific error message is passed', () => {
    render(<ConfigurationErrorPage />);

    expect(screen.getByRole('heading', { name: 'Configuration error' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      /required environment variables are missing/i,
    );
  });
});

