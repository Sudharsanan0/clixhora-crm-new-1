import type { ModuleId, Organization, Plan, UserRole } from "@/lib/types";
import { getEffectiveModules } from "@/lib/utils";

export type Permission =
  | "leads:view"
  | "leads:create"
  | "leads:edit"
  | "tasks:edit"
  | "reports:view"
  | "ai:run"
  | "org:admin"
  | "agency:manage"
  | "super_admin:governance";

export interface AccessContext {
  userId: string;
  actorName: string;
  role: UserRole;
  sessionOrgId: string;
  targetOrgId: string;
  organization: Organization;
  plans: Plan[];
  allOrganizations: Organization[];
}

export interface AccessRule {
  requiredModule?: ModuleId;
  requiredPermission?: Permission;
  superAdminOnly?: boolean;
}

export interface AccessDecision {
  allowed: boolean;
  status: number;
  code: string;
  message: string;
}

const ROLE_PERMISSIONS: Record<UserRole, Set<Permission>> = {
  super_admin: new Set<Permission>([
    "leads:view",
    "leads:create",
    "leads:edit",
    "tasks:edit",
    "reports:view",
    "ai:run",
    "org:admin",
    "agency:manage",
    "super_admin:governance"
  ]),
  agency_admin: new Set<Permission>([
    "leads:view",
    "leads:create",
    "leads:edit",
    "tasks:edit",
    "reports:view",
    "ai:run",
    "org:admin",
    "agency:manage"
  ]),
  client_admin: new Set<Permission>([
    "leads:view",
    "leads:create",
    "leads:edit",
    "tasks:edit",
    "reports:view",
    "ai:run",
    "org:admin"
  ]),
  employee: new Set<Permission>([
    "leads:view",
    "leads:create",
    "leads:edit",
    "tasks:edit",
    "reports:view",
    "ai:run"
  ]),
  client_viewer: new Set<Permission>(["leads:view", "reports:view"])
};

export function canAccessOrganization(
  role: UserRole,
  sessionOrgId: string,
  targetOrgId: string,
  allOrganizations: Organization[]
): boolean {
  if (role === "super_admin") return true;
  if (sessionOrgId === targetOrgId) return true;

  if (role === "agency_admin") {
    const target = allOrganizations.find((o) => o.id === targetOrgId);
    const sessionOrg = allOrganizations.find((o) => o.id === sessionOrgId);
    const agencyId =
      sessionOrg?.type === "agency"
        ? sessionOrg.id
        : sessionOrg?.parentOrganizationId || "org_agency";
    return Boolean(target && (target.id === agencyId || target.parentOrganizationId === agencyId));
  }

  return false;
}

export function evaluateAccess(ctx: AccessContext, rule: AccessRule): AccessDecision {
  if (rule.superAdminOnly && ctx.role !== "super_admin") {
    return {
      allowed: false,
      status: 403,
      code: "SUPER_ADMIN_REQUIRED",
      message: "Super Admin platform role required for module governance or tenant provisioning."
    };
  }

  if (!canAccessOrganization(ctx.role, ctx.sessionOrgId, ctx.targetOrgId, ctx.allOrganizations)) {
    return {
      allowed: false,
      status: 403,
      code: "CROSS_TENANT_DENIED",
      message: `Tenant isolation block: role '${ctx.role}' cannot access organization '${ctx.targetOrgId}'.`
    };
  }

  if (ctx.organization.status === "Suspended" && ctx.role !== "super_admin") {
    return {
      allowed: false,
      status: 403,
      code: "ORGANIZATION_SUSPENDED",
      message: `Organization '${ctx.organization.name}' is currently suspended.`
    };
  }

  if (rule.requiredModule && ctx.role !== "super_admin") {
    const effective = getEffectiveModules(ctx.organization, ctx.plans);
    if (!effective.has(rule.requiredModule)) {
      return {
        allowed: false,
        status: 403,
        code: "MODULE_DISABLED",
        message: `Module '${rule.requiredModule}' is not enabled for '${ctx.organization.name}'.`
      };
    }
  }

  if (rule.requiredPermission) {
    const perms = ROLE_PERMISSIONS[ctx.role];
    if (!perms.has(rule.requiredPermission)) {
      return {
        allowed: false,
        status: 403,
        code: ctx.role === "client_viewer" ? "READ_ONLY_ROLE" : "PERMISSION_DENIED",
        message: `Role '${ctx.role}' lacks permission '${rule.requiredPermission}'.`
      };
    }
  }

  return { allowed: true, status: 200, code: "OK", message: "Allowed" };
}
