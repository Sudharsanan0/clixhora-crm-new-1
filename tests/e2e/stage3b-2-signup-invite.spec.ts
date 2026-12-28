import { expect, test } from '@playwright/test';

// LOCAL TEST ONLY — seeded exclusively by scripts/seed-e2e-users.ts against http://127.0.0.1:54321.
const LOCAL_TEST_PASSWORD = 'LocalE2E-TestOnly-ChangeMe!2026';

const USERS = {
  owner: 'e2e-owner@clixhora.test',
  employee: 'e2e-employee@clixhora.test',
} as const;

async function loginAs(page: import('@playwright/test').Page, email: string) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(LOCAL_TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test.describe('Stage 3B-2: Signup and Employees (local Supabase E2E)', () => {
  test('seeded owner sees /organization/employees with member list and Invite button', async ({
    page,
  }) => {
    await loginAs(page, USERS.owner);
    await expect(page).toHaveURL('/organization');

    await page.goto('/organization/employees');
    await expect(page).toHaveURL('/organization/employees');
    await expect(page.getByRole('heading', { name: 'Employees' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Invite employee' })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('seeded employee is redirected away from /organization/employees', async ({ page }) => {
    await loginAs(page, USERS.employee);
    await expect(page).toHaveURL('/employee');

    await page.goto('/organization/employees');
    await expect(page).toHaveURL('/employee');
    await expect(page.getByRole('button', { name: 'Invite employee' })).toHaveCount(0);
  });

  test('/signup renders and requires consent checkbox', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.getByRole('heading', { name: 'Start free trial' })).toBeVisible();

    await page.getByLabel('Full name').fill('Trial User');
    await page.getByLabel('Work email').fill('trial-e2e@clixhora.test');
    await page.getByLabel('Organization name').fill('Trial Workspace');
    await page.getByLabel('Password', { exact: true }).fill('StrongPass!2026');
    await page.getByLabel('Confirm password').fill('StrongPass!2026');
    await page.getByRole('button', { name: 'Start free trial' }).click();

    await expect(page.getByRole('alert')).toContainText(/agree to the terms/i);
  });
});

