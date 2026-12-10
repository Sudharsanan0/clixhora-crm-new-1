/**
 * Better Auth configuration blueprint (Section 10 & Phase 1).
 * Supports multi-tenant organizations (standard | agency via parentOrganizationId),
 * memberships, role permissions, and session-scoped activeOrganizationId.
 */
export const betterAuthConfig = {
  appName: "Universal CRM SaaS",
  basePath: "/api/auth",
  session: {
    expiresInSeconds: 60 * 60 * 24 * 7,
    cookieCacheEnabled: true
  },
  organizations: {
    allowUserToCreateOrganization: false, // Provisioned via Super Admin or verified signup
    additionalFields: {
      type: { type: "string", defaultValue: "standard" },
      parentOrganizationId: { type: "string", required: false },
      planId: { type: "string", defaultValue: "trial" }
    }
  }
} as const;
