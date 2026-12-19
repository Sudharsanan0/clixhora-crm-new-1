import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasOverflow).toBe(false);
}

test.describe('Stage 1 logins and portal layouts', () => {
  test('renders unified /login page with 2 workspaces, redirects org/employee legacy URLs, and keeps /super-admin/login accessible directly', async ({
    page,
  }, testInfo) => {
    for (const legacyPath of ['/organization/login', '/employee/login']) {
      await page.goto(legacyPath);
      await expect(page).toHaveURL('/login');
      await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    }

    await page.goto('/login');
    // Production build hides dev-only UI (fix/landing-and-login-safety)
    await expect(page.getByText('Development Mode', { exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Work email')).toBeVisible();
    await expect(page.getByText(/super admin/i)).toHaveCount(0);

    const passwordInput = page.getByLabel('Password', { exact: true });
    await expect(passwordInput).toBeVisible();
    await expect(passwordInput).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Hide password' }).click();
    await expect(passwordInput).toHaveAttribute('type', 'password');

    const radioGroup = page.getByRole('radiogroup', { name: /workspace selection/i });
    await expect(radioGroup.getByRole('radio')).toHaveCount(2);
    await radioGroup.getByRole('radio', { name: /employee portal/i }).click();
    // Production build hides dev-only UI (fix/landing-and-login-safety)
    await expect(page.getByRole('link', { name: /preview workspace/i })).toHaveCount(0);

    await page.getByRole('button', { name: /continue to workspace/i }).click();
    await expect(page.getByRole('status')).toContainText(/not connected yet/i);
    await expectNoHorizontalOverflow(page);

    await page.screenshot({
      path: `test-results/screenshots/${testInfo.project.name}-unified-login.png`,
      fullPage: true,
    });

    await page.goto('/super-admin/login');
    await expect(page.getByRole('heading', { name: 'Super Admin Login' })).toBeVisible();
  });

  test('Unified login Forgot password link opens Stage 3 placeholder page', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: 'Forgot password?' }).click();
    await expect(page).toHaveURL('/forgot-password');
    await expect(page.getByText('Coming in Stage 3', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Forgot password' })).toBeVisible();
  });

  test('Super Admin and Organization Admin portals adapt cleanly between desktop sidebar and 390px drawer', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name.startsWith('mobile');

    await page.goto('/super-admin');
    if (isMobile) {
      await expect(page.getByLabel('Super Admin sidebar')).toBeHidden();
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      const drawer = page.getByLabel('Super Admin mobile drawer');
      await expect(drawer).toBeVisible();
      await expect(drawer.getByText('Module Control Center')).toBeVisible();
      await drawer.getByRole('link', { name: 'Module Library' }).click();
      await expect(page).toHaveURL('/super-admin/modules');
      await expect(
        page.getByRole('heading', { name: 'Module Library', exact: true }),
      ).toBeVisible();
    } else {
      const sidebar = page.getByLabel('Super Admin sidebar');
      await expect(sidebar).toBeVisible();
      await expect(sidebar.getByText('Platform Overview')).toBeVisible();
      await expect(sidebar.getByText('System Administration')).toBeVisible();

      const sidebarNav = sidebar.getByRole('navigation', { name: 'Super Admin navigation' });
      await sidebarNav.evaluate((el) => {
        el.scrollTop = 300;
      });
      await expect(
        page.getByRole('heading', { name: 'Dashboard', exact: true }),
      ).toBeInViewport();

      await sidebar.getByRole('link', { name: 'Module Library' }).click();
      await expect(page).toHaveURL('/super-admin/modules');
      await expect(sidebar.getByRole('link', { name: 'Module Library' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    }
    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: `test-results/screenshots/${testInfo.project.name}-super-admin.png`,
      fullPage: true,
    });

    await page.goto('/organization');
    if (isMobile) {
      await page.getByRole('button', { name: 'Open navigation menu' }).click();
      const drawer = page.getByLabel('Organization Admin mobile drawer');
      await expect(drawer.getByText('Agency Management')).toHaveCount(0);
    } else {
      const sidebar = page.getByLabel('Organization Admin sidebar');
      await expect(
        sidebar.getByRole('heading', { name: 'Workspace', exact: true }),
      ).toBeVisible();
      await expect(
        sidebar.getByRole('heading', { name: 'Agency Management', exact: true }),
      ).toHaveCount(0);
    }
    await expectNoHorizontalOverflow(page);
    await page.screenshot({
      path: `test-results/screenshots/${testInfo.project.name}-organization.png`,
      fullPage: true,
    });
  });

  test('Employee portal shows sidebar on desktop and 5-tab bottom bar on 390px phone', async ({
    page,
  }, testInfo) => {
    const isMobile = testInfo.project.name.startsWith('mobile');

    await page.goto('/employee');
    await expectNoHorizontalOverflow(page);

    if (isMobile) {
      await expect(page.getByLabel('Employee Portal sidebar')).toBeHidden();
      const bottomBar = page.getByLabel('Employee mobile navigation');
      await expect(bottomBar).toBeVisible();

      for (const label of ['Today', 'Leads', 'Calendar', 'Messages', 'More']) {
        await expect(bottomBar.getByText(label, { exact: true })).toBeVisible();
      }

      await bottomBar.getByRole('link', { name: 'Leads' }).click();
      await expect(page).toHaveURL('/employee/leads');
      await expect(
        page.getByRole('heading', { name: 'My Leads', exact: true }),
      ).toBeVisible();
      await expect(bottomBar.getByRole('link', { name: 'Leads' })).toHaveAttribute(
        'aria-current',
        'page',
      );

      await page.screenshot({
        path: `test-results/screenshots/${testInfo.project.name}-employee.png`,
        fullPage: true,
      });

      await bottomBar.getByRole('button', { name: 'More' }).click();
      const drawer = page.getByLabel('Employee Portal mobile drawer');
      await expect(drawer).toBeVisible();
      await expect(drawer.getByText('Productivity')).toBeVisible();
    } else {
      await expect(page.getByLabel('Employee mobile navigation')).toBeHidden();
      const sidebar = page.getByLabel('Employee Portal sidebar');
      await expect(sidebar).toBeVisible();
      await expect(sidebar.getByText('My Workspace')).toBeVisible();
      await page.screenshot({
        path: `test-results/screenshots/${testInfo.project.name}-employee.png`,
        fullPage: true,
      });
    }
  });
});
