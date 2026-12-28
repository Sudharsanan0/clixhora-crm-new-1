import { expect, test } from '@playwright/test';
import { generateTotpCode } from './utils/totp';

// LOCAL TEST ONLY — seeded exclusively by scripts/seed-e2e-users.ts against http://127.0.0.1:54321.
const LOCAL_TEST_PASSWORD = 'LocalE2E-TestOnly-ChangeMe!2026';
const OWNER_EMAIL = 'e2e-owner@clixhora.test';
const PLATFORM_OWNER_EMAIL = 'e2e-platform-owner@clixhora.test';

test.describe('Stage 3B-3 Super Admin Login & MFA (local Supabase E2E)', () => {
  test('/super-admin when logged out redirects to /super-admin/login', async ({ page }) => {
    await page.goto('/super-admin');
    await expect(page).toHaveURL('/super-admin/login');
    await expect(page.getByRole('heading', { name: 'Super Admin Login' })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(1);
  });

  test('seeded org owner at /super-admin/login sees generic error and never the dashboard', async ({
    page,
  }) => {
    await page.goto('/super-admin/login');
    await page.getByLabel(/^email$/i).fill(OWNER_EMAIL);
    await page.getByLabel(/^password$/i).fill(LOCAL_TEST_PASSWORD);
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
    await expect(page).toHaveURL('/super-admin/login');
    await expect(page.getByRole('table')).toHaveCount(0);

    // Confirm session was cleared so visiting /super-admin stays blocked.
    await page.goto('/super-admin');
    await expect(page).toHaveURL('/super-admin/login');
  });

  test('no public or org page links to /super-admin', async ({ page }) => {
    for (const path of ['/', '/login', '/signup', '/forgot-password']) {
      await page.goto(path);
      await expect(page.locator('a[href^="/super-admin"]')).toHaveCount(0);
    }

    await page.goto('/login');
    await page.getByLabel('Work email').fill(OWNER_EMAIL);
    await page.getByLabel('Password', { exact: true }).fill(LOCAL_TEST_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/organization');
    await expect(page.locator('a[href^="/super-admin"]')).toHaveCount(0);
  });

  test('local platform owner completes full TOTP MFA enrolment, views orgs table, and logs out', async ({
    page,
  }, testInfo) => {
    // Run the mutating enrolment test on desktop-chrome only to avoid cross-project factor races.
    test.skip(
      testInfo.project.name !== 'desktop-chrome',
      'MFA enrolment mutates the seeded platform user factor; run once on desktop-chrome.',
    );

    await page.goto('/super-admin/login');
    await page.getByLabel(/^email$/i).fill(PLATFORM_OWNER_EMAIL);
    await page.getByLabel(/^password$/i).fill(LOCAL_TEST_PASSWORD);
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByRole('heading', { name: /enrol totp mfa/i })).toBeVisible();

    // QR code must be rendered via <img> only.
    const qrImg = page.getByRole('img', { name: /totp authenticator qr code/i });
    await expect(qrImg).toBeVisible();
    const secret = (await page.getByTestId('mfa-secret').textContent())?.trim() ?? '';
    expect(secret.length).toBeGreaterThanOrEqual(16);

    const code = generateTotpCode(secret);
    await page.getByLabel(/6-digit authentication code/i).fill(code);
    await page.getByRole('button', { name: /verify and continue/i }).click();

    await expect(page).toHaveURL('/super-admin');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByText('Test Realty')).toBeVisible();
    await expect(page.getByText('Test Academy')).toBeVisible();

    await page.getByRole('complementary', { name: 'Super Admin sidebar' }).getByRole('button', {
      name: 'Logout',
    }).click();
    await expect(page).toHaveURL('/super-admin/login');

    // Re-login now sees the verify screen (verified factor exists).
    await page.getByLabel(/^email$/i).fill(PLATFORM_OWNER_EMAIL);
    await page.getByLabel(/^password$/i).fill(LOCAL_TEST_PASSWORD);
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: /enter verification code/i })).toBeVisible();

    const secondCode = generateTotpCode(secret);
    await page.getByLabel(/6-digit authentication code/i).fill(secondCode);
    await page.getByRole('button', { name: /verify code/i }).click();
    await expect(page).toHaveURL('/super-admin');
    await expect(page.getByText('Test Realty')).toBeVisible();
  });
});

