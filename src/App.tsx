import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { PortalPlaceholderPage } from '@/components/PortalPlaceholderPage';
import { ThemeProvider } from '@/lib/theme';
import {
  EMPLOYEE_NAVIGATION,
  ORGANIZATION_NAVIGATION,
  SUPER_ADMIN_NAVIGATION,
  type PortalNavigationConfig,
} from '@/config/navigation';
import { EmployeeLayout } from '@/layouts/EmployeeLayout';
import { OrganizationLayout } from '@/layouts/OrganizationLayout';
import { SuperAdminLayout } from '@/layouts/SuperAdminLayout';
import { LandingPage } from '@/pages/LandingPage';
import { Stage3PlaceholderPage } from '@/pages/Stage3PlaceholderPage';
import { UnifiedLoginPage } from '@/pages/UnifiedLoginPage';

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
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
      <div className="max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">404</p>
        <h1 className="text-2xl font-bold text-slate-950 dark:text-slate-50">Page not found</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          This route does not exist in the Stage 1 Clixhora CRM shell.
        </p>
        <Link
          to="/"
          className="inline-flex h-10 items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white hover:bg-[#5831B8]"
        >
          Back to portal directory
        </Link>
      </div>
    </main>
  );
}

export function AppRoutes() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        <Route path="/login" element={<UnifiedLoginPage />} />
        <Route path="/super-admin/login" element={<Navigate to="/login" replace />} />
        <Route path="/organization/login" element={<Navigate to="/login" replace />} />
        <Route path="/employee/login" element={<Navigate to="/login" replace />} />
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
        <Route
          path="/privacy-policy"
          element={
            <Stage3PlaceholderPage
              title="Privacy Policy"
              description="Clixhora DPDP privacy notice and data-processing documentation will be published prior to commercial launch."
              backToPath="/"
              backToLabel="Back to Yajamaan CRM"
            />
          }
        />
        <Route
          path="/terms"
          element={
            <Stage3PlaceholderPage
              title="Terms and Conditions"
              description="Yajamaan CRM commercial terms of service will be published prior to paid launch."
              backToPath="/"
              backToLabel="Back to Yajamaan CRM"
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
    </ThemeProvider>
  );
}

export default AppRoutes;
