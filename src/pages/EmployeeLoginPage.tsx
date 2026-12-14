import { LoginPage } from '@/components/LoginPage';

export function EmployeeLoginPage() {
  return (
    <LoginPage
      portalTitle="Employee Login"
      badgeText="Sales & Staff Workspace"
      subtitle="Access your daily follow-ups, assigned leads, calendar, and messages."
      emailPlaceholder="sales@company.com"
      noticeTitle="Invite-only access"
      noticeBody="Employees join only via an invite from their Organization Admin. No public sign-up is available."
      previewPortalPath="/employee"
      previewPortalLabel="Preview Employee layout"
      forgotPasswordPath="/forgot-password"
      mobileFirst
    />
  );
}
