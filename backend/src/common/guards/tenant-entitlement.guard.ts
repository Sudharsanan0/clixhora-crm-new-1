import { evaluateAccess, type AccessContext, type AccessRule } from "@/server/access-control";

/**
 * NestJS-compatible 3-layer Access Control Guard (Blueprint Section 02 & Phase 1):
 * Layer 1: Tenant membership & agency parent-child validation
 * Layer 2: Module entitlement (Plan defaults + Super Admin overrides)
 * Layer 3: Feature limits & RBAC user permissions
 */
export class TenantEntitlementGuard {
  canActivate(ctx: AccessContext, rule: AccessRule) {
    const decision = evaluateAccess(ctx, rule);
    if (!decision.allowed) {
      const err = new Error(decision.message);
      (err as Error & { statusCode?: number; code?: string }).statusCode = decision.status;
      (err as Error & { statusCode?: number; code?: string }).code = decision.code;
      throw err;
    }
    return true;
  }
}
