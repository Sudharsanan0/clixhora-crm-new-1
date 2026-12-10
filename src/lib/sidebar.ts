import type { ModuleId, Organization, Plan, SidebarGroup, UserRole } from "./types";
import { getEffectiveModules } from "./utils";

export function buildSidebarConfig(params: {
  role: UserRole;
  org: Organization;
  plans: Plan[];
  leadsCount: number;
  tasksDueCount: number;
}): { roleLabel: string; tenantLabel: string; groups: SidebarGroup[] } {
  const { role, org, plans, leadsCount, tasksDueCount } = params;
  const mods: Set<ModuleId> = getEffectiveModules(org, plans);
  const plan = plans.find((p) => p.id === org.planId) || plans[0];

  if (role === "super_admin") {
    return {
      roleLabel: "Super Admin",
      tenantLabel: "Platform Operations • ap-south-1",
      groups: [
        {
          title: "Platform Overview",
          items: [
            { id: "dashboard", label: "Platform Dashboard" },
            { id: "sa_revenue", label: "Revenue & MRR" }
          ]
        },
        {
          title: "SaaS Management",
          items: [
            { id: "sa_orgs", label: "Organizations & Clients" },
            { id: "sa_agencies", label: "Agencies & Linked Clients", tag: "NEW", tagType: "new" },
            { id: "sa_plans", label: "Subscription Plans (₹)" }
          ]
        },
        {
          title: "Module Control Center",
          items: [
            { id: "sa_modules", label: "Module Governance & Overrides", tag: "NEW", tagType: "new" }
          ]
        },
        {
          title: "AI & Integrations",
          items: [
            { id: "ai_assistant", label: "AI Allowances & Ledger" },
            { id: "sa_approvals", label: "API Approval Status", tag: "Phase 0", tagType: "lock" }
          ]
        },
        {
          title: "System & DPDP Privacy",
          items: [
            { id: "dpdp_privacy", label: "Data Requests (DPDP)", tag: "NEW", tagType: "new" },
            { id: "sa_audit", label: "Tamper-Evident Audit Logs" }
          ]
        }
      ]
    };
  }

  if (role === "employee") {
    const groups: SidebarGroup[] = [
      {
        title: "My Workspace (PWA)",
        items: [
          { id: "dashboard", label: "My Dashboard" },
          { id: "followups", label: "Follow-ups Due Today", tag: String(tasksDueCount), tagType: "new" },
          { id: "leads", label: "My Leads", tag: String(leadsCount), tagType: "count" },
          { id: "pipeline", label: "My Deals" }
        ]
      }
    ];
    if (mods.has("whatsapp_calls")) {
      groups.push({
        title: "Communication",
        items: [
          { id: "whatsapp_log", label: "WhatsApp Click-to-Chat" },
          { id: "call_log", label: "One-Tap Call Log", tag: "NEW", tagType: "new" }
        ]
      });
    }
    if (mods.has("ai_assistant")) {
      groups.push({
        title: "Productivity",
        items: [{ id: "ai_assistant", label: "AI Assistant" }]
      });
    }
    return {
      roleLabel: "Employee • Sales Rep",
      tenantLabel: `${org.name} • Field PWA`,
      groups
    };
  }

  if (role === "client_viewer") {
    return {
      roleLabel: "Client Viewer (Read-Only)",
      tenantLabel: `${org.name} • Client Portal`,
      groups: [
        {
          title: "Client Portal",
          items: [
            { id: "dashboard", label: "Campaign Overview" },
            { id: "leads", label: "Own Leads (Read-Only)", tag: String(leadsCount), tagType: "count" },
            ...(mods.has("meta_ads") ? [{ id: "meta_ads", label: "Meta Ads Report" }] : [])
          ]
        }
      ]
    };
  }

  const workspaceItems: SidebarGroup["items"] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "leads", label: "Leads", tag: String(leadsCount), tagType: "count" },
    { id: "pipeline", label: "Deals & Pipelines" },
    { id: "followups", label: "Follow-ups & Tasks", tag: tasksDueCount ? String(tasksDueCount) : undefined, tagType: "count" }
  ];
  if (mods.has("lead_assignment")) {
    workspaceItems.push({ id: "assignment_sla", label: "Assignment & Speed SLA", tag: "NEW", tagType: "new" });
  }

  const marketingItems: SidebarGroup["items"] = [];
  if (mods.has("meta_ads")) marketingItems.push({ id: "meta_ads", label: "Meta Ads Analyzer" });
  if (mods.has("google_ads")) marketingItems.push({ id: "google_ads", label: "Google Ads Analyzer", tag: "v1.1", tagType: "new" });

  const commItems: SidebarGroup["items"] = [];
  if (mods.has("whatsapp_calls")) {
    commItems.push({ id: "whatsapp_log", label: "WhatsApp (Click-to-Chat)" });
    commItems.push({ id: "call_log", label: "Call Log" });
  }

  const aiItems: SidebarGroup["items"] = [];
  if (mods.has("ai_assistant")) aiItems.push({ id: "ai_assistant", label: "AI Assistant & Usage" });
  if (mods.has("automation")) aiItems.push({ id: "automation_view", label: "Workflow Automation", tag: "v1.1", tagType: "new" });

  const groups: SidebarGroup[] = [{ title: "Workspace", items: workspaceItems }];
  if (marketingItems.length) groups.push({ title: "Marketing Intelligence", items: marketingItems });
  if (commItems.length) groups.push({ title: "Communication", items: commItems });
  if (aiItems.length) groups.push({ title: "AI & Automation", items: aiItems });

  groups.push({
    title: "Organization Admin",
    items: [
      { id: "team_roles", label: "Employees & Roles" },
      { id: "dpdp_privacy", label: "Data Privacy (DPDP)", tag: "NEW", tagType: "new" },
      { id: "billing", label: "Subscription & Razorpay" }
    ]
  });

  if (role === "agency_admin") {
    groups.push({
      title: "Agency Multi-Client",
      items: [
        { id: "agency_clients", label: "Client Organizations", tag: "NEW", tagType: "new" },
        { id: "client_portal_access", label: "Client Portal Access" }
      ]
    });
  }

  return {
    roleLabel: role === "agency_admin" ? "Agency Admin" : "Client Admin",
    tenantLabel: `${org.name} • ${plan.name}`,
    groups
  };
}
