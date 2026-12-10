import {
  applyModuleOverride,
  createOrganizationRecord,
  listAuditLogs,
  switchOrganizationPlan
} from "@/server/phase1-store";

/**
 * NestJS Module Governance Service (Blueprint Section 09 & Phase 1).
 * Plan defaults apply on signup/plan switch; Super Admin overrides persist across plan changes
 * and every mutation writes an immutable AuditLog entry.
 */
export class GovernanceService {
  createOrganization = createOrganizationRecord;
  applyModuleOverride = applyModuleOverride;
  switchPlan = switchOrganizationPlan;
  listAuditLogs = listAuditLogs;
}
