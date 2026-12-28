import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { PortalPlaceholderPage } from '@/components/PortalPlaceholderPage';
import {
  RequirePortalAccess,
  RequireSession,
  RequireSuperAdmin,
} from '@/components/auth/RouteGuards';
import { AuthProvider } from '@/lib/auth';
import { ThemeProvider } from '@/lib/theme';
import {
  EMPLOYEE_NAVIGATION,
  ORGANIZATION_NAVIGATION,
  SUPER_ADMIN_NAVIGATION,
  type PortalNavigationConfig,
} from '@/config/navigation';

const LandingPage = lazy(() =>
  import('@/pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const UnifiedLoginPage = lazy(() =>
  import('@/pages/UnifiedLoginPage').then((m) => ({ default: m.UnifiedLoginPage })),
);
const ChooseWorkspacePage = lazy(() =>
  import('@/pages/ChooseWorkspacePage').then((m) => ({ default: m.ChooseWorkspacePage })),
);
const NoWorkspaceAccessPage = lazy(() =>
  import('@/pages/NoWorkspaceAccessPage').then((m) => ({ default: m.NoWorkspaceAccessPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const SignupPage = lazy(() =>
  import('@/pages/SignupPage').then((m) => ({ default: m.SignupPage })),
);
const AuthCallbackPage = lazy(() =>
  import('@/pages/AuthCallbackPage').then((m) => ({ default: m.AuthCallbackPage })),
);
const AcceptInvitePage = lazy(() =>
  import('@/pages/AcceptInvitePage').then((m) => ({ default: m.AcceptInvitePage })),
);
const EmployeesPage = lazy(() =>
  import('@/pages/EmployeesPage').then((m) => ({ default: m.EmployeesPage })),
);
const SuperAdminLoginPage = lazy(() =>
  import('@/pages/SuperAdminLoginPage').then((m) => ({ default: m.SuperAdminLoginPage })),
);
const SuperAdminDashboardPage = lazy(() =>
  import('@/pages/SuperAdminDashboardPage').then((m) => ({ default: m.SuperAdminDashboardPage })),
);
const SuperAdminLayout = lazy(() =>
  import('@/layouts/SuperAdminLayout').then((m) => ({ default: m.SuperAdminLayout })),
);
const Stage3PlaceholderPage = lazy(() =>
  import('@/pages/Stage3PlaceholderPage').then((m) => ({ default: m.Stage3PlaceholderPage })),
);
const OrganizationLayout = lazy(() =>
  import('@/layouts/OrganizationLayout').then((m) => ({ default: m.OrganizationLayout })),
);
const EmployeeLayout = lazy(() =>
  import('@/layouts/EmployeeLayout').then((m) => ({ default: m.EmployeeLayout })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[#FAF9FC] text-sm font-medium text-[#777486] dark:bg-slate-950 dark:text-slate-300"
    >
      Loading Yajamaan CRM…
    </div>
  );
}

function renderPortalRoutes(
  config: PortalNavigationConfig,
  skipPaths: ReadonlySet<string> = new Set(),
  loginPath = '/login',
) {
  return config.groups.flatMap((group) =>
    group.items
      .filter((item) => !skipPaths.has(item.path))
      .map((item) => {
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
                loginPath={loginPath}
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF9FC] px-4 text-center dark:bg-slate-950">
      <div className="max-w-md space-y-4 rounded-xl border border-[#E9E5EF] bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#777486] dark:text-slate-400">
          404
        </p>
        <h1 className="text-2xl font-bold text-[#252238] dark:text-slate-50">Page not found</h1>
        <p className="text-sm text-[#777486] dark:text-slate-300">
          This route does not exist in the Stage 1 Yajamaan CRM shell.
        </p>
        <Link
          to="/"
          className="inline-flex h-10 items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white hover:bg-[#5831B8]"
        >
          Back to Yajamaan CRM
        </Link>
      </div>
    </main>
  );
}

export function AppRoutes() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />

            <Route path="/login" element={<UnifiedLoginPage />} />
            <Route path="/super-admin/login" element={<SuperAdminLoginPage />} />
            <Route path="/organization/login" element={<Navigate to="/login" replace />} />
            <Route path="/employee/login" element={<Navigate to="/login" replace />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route
              path="/employee/accept-invite"
              element={<AcceptInvitePage expectedPortal="employee" />}
            />
            <Route
              path="/organization/accept-invite"
              element={<AcceptInvitePage expectedPortal="admin" />}
            />

            <Route
              path="/choose-workspace"
              element={
                <RequireSession>
                  <ChooseWorkspacePage />
                </RequireSession>
              }
            />
            <Route
              path="/no-workspace-access"
              element={
                <RequireSession>
                  <NoWorkspaceAccessPage />
                </RequireSession>
              }
            />

            <Route path="/start-free-trial" element={<Navigate to="/signup" replace />} />
            <Route
              path="/privacy"
              element={
                <Stage3PlaceholderPage
                  title="Privacy Policy"
                  description="Yajamaan CRM DPDP privacy notice and data-processing documentation will be published prior to commercial launch."
                  backToPath="/"
                  backToLabel="Back to Yajamaan CRM"
                />
              }
            />
            <Route
              path="/privacy-policy"
              element={
                <Stage3PlaceholderPage
                  title="Privacy Policy"
                  description="Yajamaan CRM DPDP privacy notice and data-processing documentation will be published prior to commercial launch."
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

            <Route
              path="/super-admin"
              element={
                <RequireSuperAdmin>
                  <SuperAdminLayout />
                </RequireSuperAdmin>
              }
            >
              <Route index element={<SuperAdminDashboardPage />} />
              {renderPortalRoutes(
                SUPER_ADMIN_NAVIGATION,
                new Set(['/super-admin']),
                '/super-admin/login',
              )}
            </Route>

            <Route
              path="/organization"
              element={
                <RequirePortalAccess requiredPortal="admin">
                  <OrganizationLayout />
                </RequirePortalAccess>
              }
            >
              <Route path="employees" element={<EmployeesPage />} />
              <Route
                path="settings/employees"
                element={<Navigate to="/organization/employees" replace />}
              />
              {renderPortalRoutes(
                ORGANIZATION_NAVIGATION,
                new Set(['/organization/employees']),
              )}
            </Route>

            <Route
              path="/employee"
              element={
                <RequirePortalAccess requiredPortal="employee">
                  <EmployeeLayout />
                </RequirePortalAccess>
              }
            >
              {renderPortalRoutes(EMPLOYEE_NAVIGATION)}
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default AppRoutes;
