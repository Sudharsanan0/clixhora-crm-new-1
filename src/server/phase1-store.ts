import {
  API_APPROVALS,
  ASSIGNMENT_RULES,
  GOOGLE_CAMPAIGNS,
  INITIAL_AI_LEDGER,
  INITIAL_AUDIT_LOGS,
  INITIAL_DPDP_REQUESTS,
  INITIAL_LEADS,
  INITIAL_ORGANIZATIONS,
  INITIAL_TASKS,
  META_CAMPAIGNS,
  MODULES,
  PLANS,
  TEAM_MEMBERS
} from "@/lib/data";
import { buildSidebarConfig } from "@/lib/sidebar";
import type { Lead, ModuleId, Organization, TaskItem, UserRole } from "@/lib/types";
import { getEffectiveModules, normalizeIndianPhone } from "@/lib/utils";
import { evaluateAccess, type AccessContext, type AccessRule } from "./access-control";

export interface AuditEntry {
  time: string;
  orgId: string | null;
  actor: string;
  org: string;
  action: string;
  detail: string;
}

export interface Phase1Store {
  organizations: Organization[];
  leads: Lead[];
  tasks: TaskItem[];
  aiLedger: typeof INITIAL_AI_LEDGER;
  auditLogs: AuditEntry[];
  dpdpRequests: typeof INITIAL_DPDP_REQUESTS;
}

function createInitialStore(): Phase1Store {
  return {
    organizations: structuredClone(INITIAL_ORGANIZATIONS),
    leads: structuredClone(INITIAL_LEADS),
    tasks: structuredClone(INITIAL_TASKS),
    aiLedger: structuredClone(INITIAL_AI_LEDGER),
    auditLogs: INITIAL_AUDIT_LOGS.map((a) => ({ ...a, orgId: null })),
    dpdpRequests: structuredClone(INITIAL_DPDP_REQUESTS)
  };
}

const globalForStore = globalThis as unknown as { __unicrmPhase1Store?: Phase1Store };

export function getStore(): Phase1Store {
  if (!globalForStore.__unicrmPhase1Store) {
    globalForStore.__unicrmPhase1Store = createInitialStore();
  }
  return globalForStore.__unicrmPhase1Store;
}

export function resetStoreForTests(): Phase1Store {
  globalForStore.__unicrmPhase1Store = createInitialStore();
  return globalForStore.__unicrmPhase1Store;
}

export interface SessionIdentity {
  userId: string;
  actorName: string;
  role: UserRole;
  sessionOrgId: string;
  targetOrgId?: string;
}

export function resolveAccess(identity: SessionIdentity, rule: AccessRule) {
  const store = getStore();
  const targetOrgId = identity.targetOrgId || identity.sessionOrgId;
  const org = store.organizations.find((o) => o.id === targetOrgId);
  if (!org) {
    return {
      ok: false as const,
      status: 404,
      code: "ORG_NOT_FOUND",
      message: `Organization '${targetOrgId}' not found.`
    };
  }
  const ctx: AccessContext = {
    userId: identity.userId,
    actorName: identity.actorName,
    role: identity.role,
    sessionOrgId: identity.sessionOrgId,
    targetOrgId,
    organization: org,
    plans: PLANS,
    allOrganizations: store.organizations
  };
  const decision = evaluateAccess(ctx, rule);
  if (!decision.allowed) {
    return {
      ok: false as const,
      status: decision.status,
      code: decision.code,
      message: decision.message
    };
  }
  return { ok: true as const, org, store };
}

export function getBootstrapPayload(identity: SessionIdentity) {
  const store = getStore();
  const targetOrgId = identity.targetOrgId || identity.sessionOrgId;
  const check = resolveAccess(identity, {});
  if (!check.ok) return check;

  const org = check.org;
  const effectiveModules = Array.from(getEffectiveModules(org, PLANS));

  let orgLeads = store.leads.filter((l) => l.orgId === org.id);
  if (identity.role === "employee" && org.id === "org_skyline") {
    orgLeads = orgLeads.filter((l) => l.ownerId === "u_aarav");
  }

  const orgTasks = store.tasks.filter((t) => t.orgId === org.id);
  const sidebar = buildSidebarConfig({
    role: identity.role,
    org,
    plans: PLANS,
    leadsCount: orgLeads.length,
    tasksDueCount: orgTasks.filter((t) => !t.done).length
  });

  const visibleOrgs =
    identity.role === "super_admin"
      ? store.organizations
      : identity.role === "agency_admin"
      ? store.organizations.filter(
          (o) => o.id === "org_agency" || o.parentOrganizationId === "org_agency"
        )
      : [org];

  const visibleAuditLogs =
    identity.role === "super_admin"
      ? store.auditLogs
      : store.auditLogs.filter((a) => a.org === org.name || a.orgId === org.id);

  return {
    ok: true as const,
    status: 200,
    data: {
      session: {
        userId: identity.userId,
        actorName: identity.actorName,
        role: identity.role,
        sessionOrgId: identity.sessionOrgId,
        activeOrgId: targetOrgId
      },
      organization: org,
      organizations: visibleOrgs,
      plans: PLANS,
      modules: MODULES,
      effectiveModules,
      sidebar,
      leads: orgLeads,
      tasks: orgTasks,
      campaigns: META_CAMPAIGNS.filter((c) => c.orgId === org.id),
      googleCampaigns: effectiveModules.includes("google_ads") ? GOOGLE_CAMPAIGNS : [],
      assignmentRules: ASSIGNMENT_RULES.filter((r) => r.orgId === org.id),
      teamMembers: TEAM_MEMBERS.filter((m) => m.orgId === org.id),
      aiLedger:
        identity.role === "super_admin"
          ? store.aiLedger
          : store.aiLedger.filter((l) => l.org === org.name),
      dpdpRequests:
        identity.role === "super_admin"
          ? store.dpdpRequests
          : store.dpdpRequests.filter((r) => r.orgName === org.name),
      auditLogs: visibleAuditLogs,
      apiApprovals: identity.role === "super_admin" ? API_APPROVALS : []
    }
  };
}

export function createLeadRecord(
  identity: SessionIdentity,
  input: {
    name: string;
    phoneRaw: string;
    city?: string;
    dealValue?: number;
    campaign?: string;
  }
) {
  const check = resolveAccess(identity, {
    requiredModule: "core_crm",
    requiredPermission: "leads:create"
  });
  if (!check.ok) return check;

  const { org, store } = check;
  const phoneE164 = normalizeIndianPhone(input.phoneRaw);
  const dup = store.leads.some((l) => l.orgId === org.id && l.phoneE164 === phoneE164);
  const members = TEAM_MEMBERS.filter((m) => m.orgId === org.id);
  const assignee = members[0] || { id: "u_rep", name: "Assigned Rep" };

  const lead: Lead = {
    id: "L-" + (1050 + store.leads.length),
    orgId: org.id,
    name: input.name,
    phoneRaw: input.phoneRaw,
    phoneE164,
    email: "new.lead@example.in",
    company: "Prospect",
    city: input.city || "Mumbai",
    source: "CRM Manual",
    campaign: input.campaign || "Direct",
    adSet: "Manual Entry",
    formName: "CRM Quick Add",
    stage: "New Lead",
    dealValue: Number(input.dealValue || 0),
    ownerId: assignee.id,
    ownerName: assignee.name,
    slaStatus: "warning",
    slaText: `${org.slaMinutes}m 00s left`,
    createdAt: "Just now",
    duplicateFlag: dup,
    consent: {
      purpose: "Sales consultation via WhatsApp/Call",
      noticeShown: "DPDP Privacy Notice v2.1",
      capturedAt: "2026-12-10 Just now"
    },
    aiSummary: "Newly added lead awaiting first WhatsApp/call touch.",
    nextBestAction: "Send quick intro template on WhatsApp within SLA.",
    logs: [
      {
        type: "meta",
        by: "Assignment Rule",
        time: "Just now",
        text: `Auto-assigned to ${assignee.name} with ${org.slaMinutes}-min Speed-to-Lead SLA.`
      }
    ]
  };
  store.leads.unshift(lead);
  return { ok: true as const, status: 201, data: lead };
}

export function updateLeadRecord(
  identity: SessionIdentity,
  leadId: string,
  patch: { stage?: string; logEntry?: { type: "whatsapp" | "call"; text: string } }
) {
  const check = resolveAccess(identity, {
    requiredModule: "core_crm",
    requiredPermission: "leads:edit"
  });
  if (!check.ok) return check;

  const { org, store } = check;
  const lead = store.leads.find((l) => l.id === leadId);
  if (!lead) {
    return { ok: false as const, status: 404, code: "LEAD_NOT_FOUND", message: "Lead not found." };
  }
  if (lead.orgId !== org.id && identity.role !== "super_admin") {
    return {
      ok: false as const,
      status: 403,
      code: "CROSS_TENANT_DENIED",
      message: "Cannot modify a lead belonging to another organization."
    };
  }

  if (patch.stage) lead.stage = patch.stage;
  if (patch.logEntry) {
    lead.logs.push({
      type: patch.logEntry.type,
      by: lead.ownerName,
      time: "Just now",
      text: patch.logEntry.text
    });
    if (lead.slaStatus === "warning") {
      lead.slaStatus = "met";
      lead.slaText = "1m 20s response";
    }
    if (lead.stage === "New Lead") lead.stage = "Contacted";
  }

  return { ok: true as const, status: 200, data: lead };
}

export function createOrganizationRecord(
  identity: SessionIdentity,
  input: { name: string; type: "standard" | "agency"; planId: string; email: string }
) {
  const check = resolveAccess(identity, { superAdminOnly: true });
  if (!check.ok) return check;

  const { store } = check;
  const plan = PLANS.find((p) => p.id === input.planId) || PLANS[0];
  const created: Organization = {
    id: "org_" + Date.now().toString().slice(-5),
    name: input.name,
    industry: "Lead Ads Business",
    type: input.type,
    parentOrganizationId: null,
    planId: plan.id,
    status: "Active",
    billingState: plan.id === "trial" ? "Trial • 14 days left" : "Paid (Razorpay)",
    ownerName: "Workspace Owner",
    ownerEmail: input.email,
    seatsUsed: 1,
    aiUsed: 0,
    slaMinutes: 5,
    metaSyncFreshness: "Just connected",
    overrides: { added: [], revoked: [] }
  };
  store.organizations.push(created);
  store.auditLogs.unshift({
    time: "Just now",
    orgId: created.id,
    actor: identity.actorName,
    org: created.name,
    action: "Organization Provisioned",
    detail: `Created with plan '${plan.name}' (auto-applied ${plan.defaultModules.length} default modules)`
  });
  return { ok: true as const, status: 201, data: created };
}

export function applyModuleOverride(
  identity: SessionIdentity,
  input: { organizationId: string; moduleId: ModuleId; action: "grant" | "revoke"; reason: string }
) {
  const check = resolveAccess(identity, { superAdminOnly: true });
  if (!check.ok) return check;
  if (!input.reason || !input.reason.trim()) {
    return {
      ok: false as const,
      status: 400,
      code: "REASON_REQUIRED",
      message: "Mandatory audit reason is required for module overrides."
    };
  }

  const { store } = check;
  const targetOrg = store.organizations.find((o) => o.id === input.organizationId);
  const mod = MODULES.find((m) => m.id === input.moduleId);
  if (!targetOrg || !mod) {
    return { ok: false as const, status: 404, code: "NOT_FOUND", message: "Org or module not found." };
  }

  const plan = PLANS.find((p) => p.id === targetOrg.planId) || PLANS[0];
  if (input.action === "grant") {
    targetOrg.overrides.revoked = targetOrg.overrides.revoked.filter((id) => id !== input.moduleId);
    if (!plan.defaultModules.includes(input.moduleId) && !targetOrg.overrides.added.includes(input.moduleId)) {
      targetOrg.overrides.added.push(input.moduleId);
    }
  } else {
    targetOrg.overrides.added = targetOrg.overrides.added.filter((id) => id !== input.moduleId);
    if (plan.defaultModules.includes(input.moduleId) && !targetOrg.overrides.revoked.includes(input.moduleId)) {
      targetOrg.overrides.revoked.push(input.moduleId);
    }
  }

  store.auditLogs.unshift({
    time: "Just now",
    orgId: targetOrg.id,
    actor: identity.actorName,
    org: targetOrg.name,
    action: input.action === "grant" ? "Module Override Granted" : "Module Access Revoked",
    detail: `${mod.name} (${mod.id}) — Reason: ${input.reason.trim()}`
  });

  return {
    ok: true as const,
    status: 200,
    data: {
      organization: targetOrg,
      effectiveModules: Array.from(getEffectiveModules(targetOrg, PLANS))
    }
  };
}

export function switchOrganizationPlan(
  identity: SessionIdentity,
  input: { organizationId: string; planId: string }
) {
  const check = resolveAccess(
    { ...identity, targetOrgId: input.organizationId },
    { requiredPermission: "org:admin" }
  );
  if (!check.ok) return check;

  const { org, store } = check;
  const plan = PLANS.find((p) => p.id === input.planId);
  if (!plan) {
    return { ok: false as const, status: 404, code: "PLAN_NOT_FOUND", message: "Plan not found." };
  }

  const oldPlan = org.planId;
  org.planId = plan.id;
  org.billingState = plan.id === "trial" ? "Trial • 14 days left" : "Paid (Razorpay)";
  store.auditLogs.unshift({
    time: "Just now",
    orgId: org.id,
    actor: identity.actorName,
    org: org.name,
    action: "Subscription Plan Changed",
    detail: `Changed plan from '${oldPlan}' to '${plan.id}' (Super Admin overrides preserved)`
  });

  return {
    ok: true as const,
    status: 200,
    data: {
      organization: org,
      effectiveModules: Array.from(getEffectiveModules(org, PLANS))
    }
  };
}

export function listAuditLogs(identity: SessionIdentity) {
  const check = resolveAccess(identity, {});
  if (!check.ok) return check;
  const { org, store } = check;
  const logs =
    identity.role === "super_admin"
      ? store.auditLogs
      : store.auditLogs.filter((a) => a.org === org.name || a.orgId === org.id);
  return { ok: true as const, status: 200, data: logs };
}
