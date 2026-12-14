import { LoginPage } from '@/components/LoginPage';

export function OrganizationLoginPage() {
  return (
    <LoginPage
      portalTitle="Organization Admin Login"
      badgeText="Business & Agency Workspace"
      subtitle="Sign in to manage your leads, team, Meta Lead Ads, and workspace settings."
      emailPlaceholder="owner@company.com"
      noticeTitle="Organization onboarding starts in Stage 3"
      noticeBody="Self-serve organization creation, trial provisioning, and role checks will be connected in Stage 3."
      previewPortalPath="/organization"
      previewPortalLabel="Preview Organization Admin layout"
      forgotPasswordPath="/forgot-password"
      startTrialPath="/start-free-trial"
    />
  );
}
