import { afterEach, describe, expect, it, vi } from 'vitest';

describe('supabase browser client', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('throws a clear error when required Vite Supabase env vars are missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.resetModules();

    await expect(import('@/lib/supabase')).rejects.toThrow(
      /VITE_SUPABASE_URL.*VITE_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it('throws naming only the missing variable when VITE_SUPABASE_PUBLISHABLE_KEY is absent', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.resetModules();

    await expect(import('@/lib/supabase')).rejects.toThrow(/VITE_SUPABASE_PUBLISHABLE_KEY/);
  });

  it('creates a typed browser client when both public env vars are provided', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example_for_unit_test');
    vi.resetModules();

    const mod = await import('@/lib/supabase');
    expect(mod.supabase).toBeDefined();
    expect(typeof mod.supabase.from).toBe('function');
    expect(typeof mod.supabase.auth.getSession).toBe('function');
  });
});
