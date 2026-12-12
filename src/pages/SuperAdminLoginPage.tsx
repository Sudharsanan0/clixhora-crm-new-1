import { LoginPage } from '@/components/LoginPage';

export function SuperAdminLoginPage() {
  return (
    <LoginPage
      portalTitle="Super Admin Login"
      badgeText="Clixhora Platform Staff"
      subtitle="Restricted access for Clixhora internal platform administrators."
      emailPlaceholder="admin@clixhora.com"
      noticeTitle="No self-registration · MFA required"
      noticeBody="Super Admin accounts cannot be created via public sign-up. Multi-factor authentication will be enforced in Stage 3."
      previewPortalPath="/super-admin"
      previewPortalLabel="Preview Super Admin layout"
    />
  );
}
