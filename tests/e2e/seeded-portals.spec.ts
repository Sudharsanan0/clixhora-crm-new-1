import { expect, test, type Page } from '@playwright/test';

// LOCAL TEST ONLY — seeded exclusively by scripts/seed-e2e-users.ts against http://127.0.0.1:54321.
const LOCAL_TEST_PASSWORD = 'LocalE2E-TestOnly-ChangeMe!2026';

const USERS = {
  owner: 'e2e-owner@clixhora.test',
  admin: 'e2e-admin@clixhora.test',
  employee: 'e2e-employee@clixhora.test',
  noMembership: 'e2e-nomembership@clixhora.test',
} as const;

async function expectNoHorizontalOverflow(page: Page) {
  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasOverflow).toBe(false);
}

async function loginAs(page: Page, email: string) {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(LOCAL_TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

async function verifyOrgLayoutAndLogout(
  page: Page,
  isMobile: boolean,
  label: string,
  projectName: string,
) {
  await expect(page).toHaveURL('/organization');

  if (isMobile) {
    const desktopSidebar = page.getByRole('complementary', { name: 'Organization Admin sidebar' });
    await expect(desktopSidebar).toBeHidden();
    await expectNoHorizontalOverflow(page);

    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    const drawer = page.getByRole('complementary', { name: 'Organization Admin mobile drawer' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('heading', { name: 'Workspace' })).toBeVisible();
    await expect(drawer.getByRole('heading', { name: 'Account & Billing' })).toBeVisible();
    await expect(drawer.getByText('Agency Management')).toHaveCount(0);

    await page.screenshot({
      path: `test-results/screenshots/${projectName}-org-${label}-drawer.png`,
      fullPage: true,
    });

    await drawer.getByRole('button', { name: 'Logout' }).click();
  } else {
    const sidebar = page.getByRole('complementary', { name: 'Organization Admin sidebar' });
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByRole('heading', { name: 'Workspace' })).toBeVisible();
    await expect(sidebar.getByRole('heading', { name: 'Account & Billing' })).toBeVisible();
    await expect(sidebar.getByText('Agency Management')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    await page.screenshot({
      path: `test-results/screenshots/${projectName}-org-${label}-sidebar.png`,
      fullPage: true,
    });

    await sidebar.getByRole('button', { name: 'Logout' }).click();
  }

  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

  await page.goto('/organization');
  await expect(page).toHaveURL('/login');
}

test.describe('QA 3B-1 B-4: Authenticated portal layouts (local Supabase E2E)', () => {
  test('owner logs in to Organization layout and logs out', async ({ page }, testInfo) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
    await loginAs(page, USERS.owner);
    await verifyOrgLayoutAndLogout(page, isMobile, 'owner', testInfo.project.name);
  });

  test('admin logs in to Organization layout and logs out', async ({ page }, testInfo) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
    await loginAs(page, USERS.admin);
    await verifyOrgLayoutAndLogout(page, isMobile, 'admin', testInfo.project.name);
  });

  test('employee logs in to Employee layout (5-tab bottom bar on 390px) and logs out', async ({
    page,
  }, testInfo) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
    await loginAs(page, USERS.employee);
    await expect(page).toHaveURL('/employee');

    const bottomBar = page.getByRole('navigation', { name: 'Employee mobile navigation' });

    if (isMobile) {
      await expect(
        page.getByRole('complementary', { name: 'Employee Portal sidebar' }),
      ).toBeHidden();
      await expect(bottomBar).toBeVisible();

      const items = bottomBar.locator('li');
      await expect(items).toHaveCount(5);
      for (const tabLabel of ['Today', 'Leads', 'Calendar', 'Messages', 'More']) {
        await expect(bottomBar.getByText(tabLabel, { exact: true })).toBeVisible();
      }
      await expectNoHorizontalOverflow(page);

      await page.screenshot({
        path: `test-results/screenshots/${testInfo.project.name}-employee-bottom-bar.png`,
        fullPage: true,
      });

      await bottomBar.getByRole('button', { name: 'More' }).click();
      const drawer = page.getByRole('complementary', { name: 'Employee Portal mobile drawer' });
      await expect(drawer).toBeVisible();
      await drawer.getByRole('button', { name: 'Logout' }).click();
    } else {
      const sidebar = page.getByRole('complementary', { name: 'Employee Portal sidebar' });
      await expect(sidebar).toBeVisible();
      await expect(sidebar.getByRole('heading', { name: 'My Workspace' })).toBeVisible();
      await expect(sidebar.getByRole('heading', { name: 'Personal' })).toBeVisible();
      await expect(bottomBar).toBeHidden();
      await expectNoHorizontalOverflow(page);

      await page.screenshot({
        path: `test-results/screenshots/${testInfo.project.name}-employee-sidebar.png`,
        fullPage: true,
      });

      await sidebar.getByRole('button', { name: 'Logout' }).click();
    }

    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

    await page.goto('/employee');
    await expect(page).toHaveURL('/login');
  });

  test('employee opening /organization is redirected to /employee', async ({ page }) => {
    const isMobile = (page.viewportSize()?.width ?? 1280) < 768;
    await loginAs(page, USERS.employee);
    await expect(page).toHaveURL('/employee');

    await page.goto('/organization');
    await expect(page).toHaveURL('/employee');
    await expect(page.getByRole('complementary', { name: 'Organization Admin sidebar' })).toHaveCount(
      0,
    );
    await expect(page.getByText('Lead Assignment Rules')).toHaveCount(0);

    // Clean logout
    if (isMobile) {
      const bottomBar = page.getByRole('navigation', { name: 'Employee mobile navigation' });
      await bottomBar.getByRole('button', { name: 'More' }).click();
      await page
        .getByRole('complementary', { name: 'Employee Portal mobile drawer' })
        .getByRole('button', { name: 'Logout' })
        .click();
    } else {
      await page
        .getByRole('complementary', { name: 'Employee Portal sidebar' })
        .getByRole('button', { name: 'Logout' })
        .click();
    }
    await expect(page).toHaveURL('/login');
  });

  test('no-membership user lands on No workspace access and logs out', async ({
    page,
  }, testInfo) => {
    await loginAs(page, USERS.noMembership);
    await expect(page).toHaveURL('/no-workspace-access');
    await expect(page.getByRole('heading', { name: 'No workspace access' })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    await page.screenshot({
      path: `test-results/screenshots/${testInfo.project.name}-no-workspace-access.png`,
      fullPage: true,
    });

    await page.getByRole('button', { name: 'Logout' }).click();
    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();

    await page.goto('/organization');
    await expect(page).toHaveURL('/login');
  });
});
