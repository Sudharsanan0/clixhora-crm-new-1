import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasOverflow).toBe(false);
}

test.describe('Stage 3B-1 auth redirects and public login checks', () => {
  test('redirects unauthenticated /organization and /employee to /login', async ({ page }) => {
    for (const protectedPath of ['/organization', '/employee']) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL('/login');
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    }
  });

  test('renders single /login form with no Super Admin link or text, redirects legacy URLs, and toggles password', async ({
    page,
  }, testInfo) => {
    for (const legacyPath of ['/organization/login', '/employee/login']) {
      await page.goto(legacyPath);
      await expect(page).toHaveURL('/login');
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    }

    await page.goto('/login');
    await expect(page.getByLabel('Work email')).toBeVisible();
    await expect(page.getByText(/super admin/i)).toHaveCount(0);
    await expect(page.locator('a[href^="/super-admin"]')).toHaveCount(0);

    const passwordInput = page.getByLabel('Password', { exact: true });
    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'password');

    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: `test-results/screenshots/${testInfo.project.name}-unified-login.png`,
      fullPage: true,
    });
  });

  test('/forgot-password renders the reset request form', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page).toHaveURL('/forgot-password');
    await expect(page.getByRole('heading', { name: 'Forgot password' })).toBeVisible();
    await expect(page.getByLabel('Work email')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send reset link' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('/super-admin when logged out redirects to /super-admin/login', async ({ page }) => {
    await page.goto('/super-admin');
    await expect(page).toHaveURL('/super-admin/login');
    await expect(page.getByRole('heading', { name: 'Super Admin Login' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
});
