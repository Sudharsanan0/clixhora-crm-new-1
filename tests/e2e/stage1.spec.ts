import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const hasOverflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(hasOverflow).toBe(false);
}

test.describe('Stage 1 logins and portal layouts', () => {
  test('renders all three login pages directly with accessible labels and no Sign up link on restricted portals', async ({
    page,
  }, testInfo) => {
    for (const loginCase of [
      {
        path: '/super-admin/login',
        heading: 'Super Admin Login',
        forbidSignUp: true,
        screenshot: 'login-super-admin.png',
      },
      {
        path: '/organization/login',
        heading: 'Organization Admin Login',
        forbidSignUp: false,
        screenshot: 'login-organization.png',
      },
      {
        path: '/employee/login',
        heading: 'Employee Login',
        forbidSignUp: true,
        screenshot: 'login-employee.png',
      },
    ]) {
      await page.goto(loginCase.path);
      await expect(page.getByRole('heading', { name: loginCase.heading })).toBeVisible();
      await expect(page.getByLabel('Work email')).toBeVisible();
      await expect(page.getByLabel('Password')).toBeVisible();

      if (loginCase.forbidSignUp) {
        await expect(page.getByRole('link', { name: /sign up/i })).toHaveCount(0);
      }

      await page.getByRole('button', { name: /sign in/i }).click();
      await expect(page.getByRole('status')).toContainText(/not connected yet/i);
      await expectNoHorizontalOverflow(page);

      if (loginCase.path === '/employee/login') {
        await page.screenshot({
          path: `test-results/screenshots/${testInfo.project.name}-${loginCase.screenshot}`,
          fullPage: true,
        });
      }
    }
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
