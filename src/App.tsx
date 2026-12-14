import { Link, Route, Routes } from 'react-router-dom';
import { PortalPlaceholderPage } from '@/components/PortalPlaceholderPage';
import {
  EMPLOYEE_NAVIGATION,
  ORGANIZATION_NAVIGATION,
  SUPER_ADMIN_NAVIGATION,
  type PortalNavigationConfig,
} from '@/config/navigation';
import { EmployeeLayout } from '@/layouts/EmployeeLayout';
import { OrganizationLayout } from '@/layouts/OrganizationLayout';
import { SuperAdminLayout } from '@/layouts/SuperAdminLayout';
import { EmployeeLoginPage } from '@/pages/EmployeeLoginPage';
import { LandingPage } from '@/pages/LandingPage';
import { OrganizationLoginPage } from '@/pages/OrganizationLoginPage';
import { Stage3PlaceholderPage } from '@/pages/Stage3PlaceholderPage';
import { SuperAdminLoginPage } from '@/pages/SuperAdminLoginPage';

function renderPortalRoutes(config: PortalNavigationConfig) {
  return config.groups.flatMap((group) =>
    group.items.map((item) => {
      const isIndex = item.path === config.basePath;
      const relativePath = isIndex
        ? undefined
        : item.path.replace(`${config.basePath}/`, '');

      return (
        <Route
          key={item.path}
          index={isIndex}
          path={relativePath}
          element={
            <PortalPlaceholderPage
              portalTitle={config.portalTitle}
              groupHeading={group.heading}
              pageTitle={item.label}
              loginPath={config.loginPath}
              isLogout={item.label === 'Logout'}
            />
          }
        />
      );
    }),
  );
}

function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">404</p>
        <h1 className="text-2xl font-bold text-slate-950">Page not found</h1>
        <p className="text-sm text-slate-600">
          This route does not exist in the Stage 1 Clixhora CRM shell.
        </p>
        <Link
          to="/"
          className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to portal directory
        </Link>
      </div>
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
      <Route path="/organization/login" element={<OrganizationLoginPage />} />
      <Route path="/employee/login" element={<EmployeeLoginPage />} />
      <Route
        path="/forgot-password"
        element={
          <Stage3PlaceholderPage
            title="Forgot password"
            description="Self-service password reset is coming in Stage 3."
          />
        }
      />
      <Route
        path="/start-free-trial"
        element={
          <Stage3PlaceholderPage
            title="Start free trial"
            description="Self-serve organization signup and 14-day free trial provisioning are coming in Stage 3."
          />
        }
      />

      <Route path="/super-admin" element={<SuperAdminLayout />}>
        {renderPortalRoutes(SUPER_ADMIN_NAVIGATION)}
      </Route>

      <Route path="/organization" element={<OrganizationLayout />}>
        {renderPortalRoutes(ORGANIZATION_NAVIGATION)}
      </Route>

      <Route path="/employee" element={<EmployeeLayout />}>
        {renderPortalRoutes(EMPLOYEE_NAVIGATION)}
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default AppRoutes;
