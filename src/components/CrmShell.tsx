"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Building2,
  Calendar,
  CheckSquare,
  CreditCard,
  Download,
  FileCheck2,
  GitBranch,
  Globe,
  Handshake,
  IndianRupee,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageCircle,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Target,
  TrendingUp,
  Users,
  Workflow,
  X
} from "lucide-react";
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
  PIPELINE_STAGES,
  PLANS,
  TEAM_MEMBERS,
  WHATSAPP_TEMPLATES
} from "@/lib/data";
import { buildSidebarConfig } from "@/lib/sidebar";
import type {
  Lead,
  ModuleDefinition,
  Organization,
  QaUiState,
  TaskItem,
  UserRole
} from "@/lib/types";
import { cn, formatINR, getEffectiveModules } from "@/lib/utils";
import { Badge, Button, CrmsKpiCard, QaStateScreen, SectionTitle, SlaBadge } from "./ui";
import { LeadDrawer } from "./LeadDrawer";
import {
  CallLogModal,
  NewLeadModal,
  NewOrgModal,
  OverrideModal,
  WhatsAppModal
} from "./Modals";

const NAV_ICONS: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4 shrink-0" />,
  leads: <Users className="h-4 w-4 shrink-0" />,
  pipeline: <GitBranch className="h-4 w-4 shrink-0" />,
  followups: <CheckSquare className="h-4 w-4 shrink-0" />,
  assignment_sla: <Target className="h-4 w-4 shrink-0" />,
  meta_ads: <Megaphone className="h-4 w-4 shrink-0" />,
  google_ads: <Globe className="h-4 w-4 shrink-0" />,
  whatsapp_log: <MessageCircle className="h-4 w-4 shrink-0" />,
  call_log: <Phone className="h-4 w-4 shrink-0" />,
  ai_assistant: <Bot className="h-4 w-4 shrink-0" />,
  automation_view: <Workflow className="h-4 w-4 shrink-0" />,
  team_roles: <Users className="h-4 w-4 shrink-0" />,
  dpdp_privacy: <Shield className="h-4 w-4 shrink-0" />,
  billing: <CreditCard className="h-4 w-4 shrink-0" />,
  agency_clients: <Building2 className="h-4 w-4 shrink-0" />,
  client_portal_access: <KeyRound className="h-4 w-4 shrink-0" />,
  sa_revenue: <BarChart3 className="h-4 w-4 shrink-0" />,
  sa_orgs: <Building2 className="h-4 w-4 shrink-0" />,
  sa_agencies: <Building2 className="h-4 w-4 shrink-0" />,
  sa_plans: <CreditCard className="h-4 w-4 shrink-0" />,
  sa_modules: <SlidersHorizontal className="h-4 w-4 shrink-0" />,
  sa_approvals: <FileCheck2 className="h-4 w-4 shrink-0" />,
  sa_audit: <Activity className="h-4 w-4 shrink-0" />
};

const VIEW_META: Record<string, [string, string]> = {
  dashboard: ["Dashboard", "Lead-to-revenue analytics, SLA speed, and deal pipeline overview"],
  leads: ["Leads", "Meta Lead Ads sync • E.164 de-duplication • DPDP consent"],
  pipeline: ["Deals & Pipeline", "Manage pipeline stages and CRM revenue attribution"],
  followups: ["Follow-ups Due Today", "Daily outreach queue for WhatsApp and call follow-ups"],
  assignment_sla: ["Assignment & Speed SLA", "Automatic lead routing rules and response SLA policies"],
  meta_ads: ["Meta Ads Analyzer", "Spend, CPL, Cost per Qualified Lead & CRM-attributed revenue"],
  google_ads: ["Google Ads Analyzer", "Search, Performance Max & Quality Score reporting"],
  whatsapp_log: ["WhatsApp Click-to-Chat", "v1 templates and logged WhatsApp follow-up conversations"],
  call_log: ["Call Log", "One-tap mobile call outcomes synced to Speed-to-Lead SLAs"],
  ai_assistant: ["AI Assistant & Usage", "Monthly AI allowance and per-action cost ledger"],
  automation_view: ["Workflow Automation", "Triggers, SLA escalations, and execution history"],
  team_roles: ["Employees & Roles", "Team management within plan permission ceiling"],
  dpdp_privacy: ["Data Privacy (DPDP)", "Consent capture, export/deletion requests & India hosting"],
  billing: ["Subscription & Razorpay", "14-day trial & monthly plans with automatic module defaults"],
  agency_clients: ["Client Organizations", "Multi-client workspaces under parent agency"],
  client_portal_access: ["Client Portal Access", "Read-only client portal access controls"],
  sa_revenue: ["Revenue & MRR", "Platform MRR, trial conversion, and AI unit economics"],
  sa_orgs: ["Organizations & Clients", "Create, verify, suspend or configure tenant workspaces"],
  sa_agencies: ["Agencies & Linked Clients", "Agency hierarchy and client-workspace quotas"],
  sa_plans: ["Subscription Plans", "Plan pricing tiers and default module sets"],
  sa_modules: ["Module Control Center", "Plan default modules and audited per-organization overrides"],
  sa_approvals: ["API Approval Status", "Meta App Review & Google Ads Basic Access tracking"],
  sa_audit: ["Audit Logs", "Tamper-evident log of module overrides & admin actions"]
};

export function CrmShell() {
  const [role, setRole] = useState<UserRole>("client_admin");
  const [orgId, setOrgId] = useState<string>("org_skyline");
  const [activeView, setActiveView] = useState<string>("dashboard");
  const [qaState, setQaState] = useState<QaUiState>("normal");
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("All");
  const [chartPeriod, setChartPeriod] = useState<"Weekly" | "Monthly" | "Yearly">("Weekly");

  const [organizations, setOrganizations] = useState<Organization[]>(INITIAL_ORGANIZATIONS);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [aiLedger, setAiLedger] = useState(INITIAL_AI_LEDGER);
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS);
  const [dpdpRequests, setDpdpRequests] = useState(INITIAL_DPDP_REQUESTS);

  const [govOrgId, setGovOrgId] = useState("org_skyline");
  const [modTab, setModTab] = useState<"overrides" | "plan_defaults" | "library">("overrides");

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [waLead, setWaLead] = useState<Lead | null>(null);
  const [callLead, setCallLead] = useState<Lead | null>(null);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [overrideTarget, setOverrideTarget] = useState<{
    org: Organization;
    mod: ModuleDefinition;
    action: "grant" | "revoke";
  } | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string; variant: "info" | "success" | "warning" }[]>([]);

  const pushToast = useCallback((text: string, variant: "info" | "success" | "warning" = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text, variant }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const apiHeaders = useCallback(
    (overrideRole?: UserRole, overrideOrg?: string) => ({
      "Content-Type": "application/json",
      "x-unicrm-role": overrideRole || role,
      "x-unicrm-org": overrideRole === "agency_admin" ? "org_agency" : overrideOrg || orgId,
      "x-unicrm-target-org": overrideOrg || orgId
    }),
    [role, orgId]
  );

  // Sync Phase 1 state from backend /api/v1/bootstrap
  const syncFromServer = useCallback(
    async (nextRole?: UserRole, nextOrgId?: string) => {
      try {
        const res = await fetch("/api/v1/bootstrap", {
          headers: apiHeaders(nextRole, nextOrgId)
        });
        if (!res.ok) return;
        const json = await res.json();
        const data = json.data;
        if (!data) return;

        if (Array.isArray(data.organizations) && data.organizations.length > 0) {
          setOrganizations((prev) => {
            const map = new Map(prev.map((o) => [o.id, o]));
            for (const o of data.organizations as Organization[]) map.set(o.id, o);
            return Array.from(map.values());
          });
        }
        if (Array.isArray(data.leads)) {
          setLeads((prev) => {
            const others = prev.filter((l) => l.orgId !== data.organization.id);
            return [...data.leads, ...others];
          });
        }
        if (Array.isArray(data.auditLogs)) {
          setAuditLogs(data.auditLogs);
        }
      } catch {
        // Fallback smoothly if offline
      }
    },
    [apiHeaders]
  );

  useEffect(() => {
    void syncFromServer();
  }, [syncFromServer]);

  const activeOrg = useMemo(
    () => organizations.find((o) => o.id === orgId) || organizations[0],
    [organizations, orgId]
  );
  const activePlan = useMemo(
    () => PLANS.find((p) => p.id === activeOrg.planId) || PLANS[0],
    [activeOrg.planId]
  );
  const effectiveModules = useMemo(
    () => getEffectiveModules(activeOrg, PLANS),
    [activeOrg]
  );

  const visibleLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = leads.filter((l) => l.orgId === activeOrg.id);
    if (role === "employee" && activeOrg.id === "org_skyline") {
      list = list.filter((l) => l.ownerId === "u_aarav");
    }
    if (q) {
      list = list.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.phoneE164.toLowerCase().includes(q) ||
          l.campaign.toLowerCase().includes(q) ||
          l.city.toLowerCase().includes(q)
      );
    }
    return list;
  }, [leads, activeOrg.id, role, searchQuery]);

  const orgTasks = useMemo(
    () => tasks.filter((t) => t.orgId === activeOrg.id),
    [tasks, activeOrg.id]
  );
  const orgCampaigns = useMemo(
    () => META_CAMPAIGNS.filter((c) => c.orgId === activeOrg.id),
    [activeOrg.id]
  );

  const sidebarConfig = useMemo(
    () =>
      buildSidebarConfig({
        role,
        org: activeOrg,
        plans: PLANS,
        leadsCount: visibleLeads.length,
        tasksDueCount: orgTasks.filter((t) => !t.done).length
      }),
    [role, activeOrg, visibleLeads.length, orgTasks]
  );

  const isViewAllowed = useMemo(
    () => sidebarConfig.groups.some((g) => g.items.some((i) => i.id === activeView)),
    [sidebarConfig, activeView]
  );

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || null,
    [leads, selectedLeadId]
  );

  const orgOptions = useMemo(
    () => organizations.filter((o) => (role === "agency_admin" ? true : o.type === "standard")),
    [organizations, role]
  );

  const handleRoleChange = (nextRole: UserRole) => {
    let nextOrg = orgId;
    if (nextRole !== "agency_admin" && activeOrg.type === "agency") {
      const firstStd = organizations.find((o) => o.type === "standard");
      if (firstStd) nextOrg = firstStd.id;
    }
    setRole(nextRole);
    setOrgId(nextOrg);
    setSelectedLeadId(null);
    setActiveView("dashboard");
    void syncFromServer(nextRole, nextOrg);
  };

  const handleToggleTask = (taskId: string) => {
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)));
    pushToast("Follow-up task updated", "success");
  };

  const handleMoveStage = async (leadId: string, dir: -1 | 1) => {
    const target = leads.find((l) => l.id === leadId);
    if (!target) return;
    const idx = PIPELINE_STAGES.indexOf(target.stage);
    const next = PIPELINE_STAGES[idx + dir];
    if (!next) return;

    const res = await fetch(`/api/v1/leads/${leadId}`, {
      method: "PATCH",
      headers: apiHeaders(),
      body: JSON.stringify({ stage: next })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      pushToast(err.message || "Stage update blocked by backend", "warning");
      return;
    }
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage: next } : l)));
    pushToast(`${target.name} moved to ${next}`, "success");
  };

  const handleChangeLeadStage = async (leadId: string, stage: string) => {
    const res = await fetch(`/api/v1/leads/${leadId}`, {
      method: "PATCH",
      headers: apiHeaders(),
      body: JSON.stringify({ stage })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      pushToast(err.message || "Update blocked by backend RBAC", "warning");
      return;
    }
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, stage } : l)));
    pushToast(`Stage updated to ${stage}`, "success");
  };

  const handleLogWhatsApp = async (leadId: string, msg: string) => {
    const text = `WhatsApp Click-to-Chat sent: "${msg.slice(0, 72)}..."`;
    await fetch(`/api/v1/leads/${leadId}`, {
      method: "PATCH",
      headers: apiHeaders(),
      body: JSON.stringify({ logEntry: { type: "whatsapp", text } })
    });
    setLeads((prev) =>
      prev.map((l) =>
        l.id !== leadId
          ? l
          : {
              ...l,
              slaStatus: l.slaStatus === "warning" ? "met" : l.slaStatus,
              slaText: l.slaStatus === "warning" ? "1m 18s response" : l.slaText,
              stage: l.stage === "New Lead" ? "Contacted" : l.stage,
              logs: [...l.logs, { type: "whatsapp", by: l.ownerName, time: "Just now", text }]
            }
      )
    );
    setWaLead(null);
    pushToast("WhatsApp outreach logged & SLA marked Met", "success");
  };

  const handleSaveCallLog = async (leadId: string, outcome: string, duration: string, notes: string) => {
    const text = `Call logged: ${outcome} (${duration}) — ${notes}`;
    await fetch(`/api/v1/leads/${leadId}`, {
      method: "PATCH",
      headers: apiHeaders(),
      body: JSON.stringify({ logEntry: { type: "call", text } })
    });
    setLeads((prev) =>
      prev.map((l) =>
        l.id !== leadId
          ? l
          : {
              ...l,
              slaStatus: l.slaStatus === "warning" ? "met" : l.slaStatus,
              slaText: l.slaStatus === "warning" ? "1m 30s response" : l.slaText,
              stage: l.stage === "New Lead" && outcome === "Connected" ? "Contacted" : l.stage,
              logs: [...l.logs, { type: "call", by: l.ownerName, time: "Just now", text }]
            }
      )
    );
    setCallLead(null);
    pushToast(`Call log saved (${outcome})`, "success");
  };

  const handleRunAi = (feature: string, units: number) => {
    if (activeOrg.aiUsed + units > activePlan.aiAllowance) {
      pushToast("AI monthly allowance reached (100%)", "warning");
      return;
    }
    setOrganizations((prev) =>
      prev.map((o) => (o.id === activeOrg.id ? { ...o, aiUsed: o.aiUsed + units } : o))
    );
    setAiLedger((prev) => [
      {
        time: "Just now",
        org: activeOrg.name,
        user: role === "employee" ? "Aarav Sharma" : activeOrg.ownerName,
        feature,
        model: units > 3 ? "gemini-pro" : "gemini-flash-lite",
        tokens: units * 410,
        costInr: units > 3 ? "₹0.34" : "₹0.05",
        units,
        status: "Success"
      },
      ...prev
    ]);
    pushToast(`${feature} generated (${units} AI units)`, "success");
  };

  const handleConfirmOverride = async (reason: string) => {
    if (!overrideTarget) return;
    const { org, mod, action } = overrideTarget;
    const res = await fetch("/api/v1/super-admin/modules/override", {
      method: "POST",
      headers: apiHeaders(),
      body: JSON.stringify({
        organizationId: org.id,
        moduleId: mod.id,
        action,
        reason
      })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      pushToast(err.message || "Override denied by backend", "warning");
      return;
    }
    setOverrideTarget(null);
    await syncFromServer();
    pushToast(`${mod.name} ${action === "grant" ? "enabled" : "revoked"} for ${org.name}`, "success");
  };

  const testModuleBackendGate = async (moduleId: string) => {
    const res = await fetch(`/api/v1/modules/${moduleId}/check`, {
      headers: apiHeaders()
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      pushToast(`API 200 OK: '${moduleId}' enabled for ${activeOrg.name}`, "success");
    } else {
      pushToast(`API ${res.status} (${json.error}): ${json.message}`, "warning");
    }
  };

  const [pageTitle] = VIEW_META[activeView] || ["Dashboard", ""];
  const aiPct = Math.round((activeOrg.aiUsed / activePlan.aiAllowance) * 100);

  // ---------- Main View Content ----------
  const renderMainContent = () => {
    if (qaState === "loading") return <QaStateScreen mode="loading" />;
    if (qaState === "empty") {
      return (
        <QaStateScreen
          mode="empty"
          title="No records found"
          message="Connect a Meta Lead Ads form or add your first lead manually to start the follow-up loop."
          primaryLabel="+ Add Lead"
          onPrimary={() => setNewLeadOpen(true)}
          onReset={() => setQaState("normal")}
        />
      );
    }
    if (qaState === "denied") {
      return (
        <QaStateScreen
          mode="denied"
          title="Access Denied (403)"
          message="Backend RBAC & Module Entitlement guard blocked this request."
          onReset={() => setQaState("normal")}
        />
      );
    }
    if (qaState === "quota") {
      return (
        <QaStateScreen
          mode="quota"
          title="Monthly Plan Quota Exceeded"
          message={`${activeOrg.name} has reached the ${activePlan.name} limit (${activePlan.aiAllowance} AI actions / ${activePlan.seats} seats).`}
          primaryLabel="Upgrade Subscription"
          onPrimary={() => {
            setQaState("normal");
            setActiveView("billing");
          }}
          onReset={() => setQaState("normal")}
        />
      );
    }
    if (!isViewAllowed) {
      return (
        <QaStateScreen
          mode="denied"
          title="Module Disabled"
          message={`Module '${activeView}' is disabled for ${activeOrg.name}.`}
          primaryLabel="Back to Dashboard"
          onPrimary={() => setActiveView("dashboard")}
        />
      );
    }

    // Tenant / Agency / Employee / Client Viewer Dashboard (Dreams CRMS Layout)
    if (activeView === "dashboard" && role !== "super_admin") {
      const totalSpend = orgCampaigns.reduce((s, c) => s + c.spend, 0);
      const totalQual = orgCampaigns.reduce((s, c) => s + c.qualifiedLeads, 0);
      const totalMetaLeads = orgCampaigns.reduce((s, c) => s + c.leads, 0);
      const totalWon = orgCampaigns.reduce((s, c) => s + c.dealsWon, 0);
      const totalRev = orgCampaigns.reduce((s, c) => s + c.crmRevenue, 0);
      const cpql = totalQual ? Math.round(totalSpend / totalQual) : 0;
      const leadToDeal = totalMetaLeads ? ((totalWon / totalMetaLeads) * 100).toFixed(1) : "0.0";
      const pipelineVal = visibleLeads.filter((l) => l.stage !== "Won").reduce((s, l) => s + l.dealValue, 0);
      const dueTasks = orgTasks.filter((t) => !t.done);

      const barHeights =
        chartPeriod === "Weekly"
          ? [38, 62, 48, 84, 72, 92, 65]
          : chartPeriod === "Monthly"
          ? [55, 68, 74, 88, 79, 95, 86]
          : [44, 58, 71, 79, 85, 92, 98];
      const barLabels =
        chartPeriod === "Weekly"
          ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
          : chartPeriod === "Monthly"
          ? ["W1", "W2", "W3", "W4", "W5", "W6", "W7"]
          : ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

      const wonDeals = visibleLeads.filter((l) => l.stage === "Won").length;
      const qualDeals = visibleLeads.filter((l) => l.stage === "Qualified" || l.stage === "Proposal Sent" || l.stage === "Site Visit / Demo").length;
      const newDeals = visibleLeads.filter((l) => l.stage === "New Lead" || l.stage === "Contacted").length;
      const totalDealsCount = Math.max(1, visibleLeads.length);

      return (
        <div className="space-y-5">
          {/* Page Header Toolbar (CRMS style) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[18px] font-bold text-[#1F2020]">Dashboard</h1>
              <p className="text-xs text-[#707070]">{activeOrg.name} • Meta Lead Ads to Revenue Overview</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="crms-topbar-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#454646]">
                <Calendar className="h-3.5 w-3.5 text-[#707070]" />
                <span>27 Nov 26 - 10 Dec 26</span>
              </div>
              <button
                type="button"
                title="Refresh data"
                onClick={() => {
                  void syncFromServer();
                  pushToast("Dashboard metrics refreshed", "success");
                }}
                className="crms-topbar-btn grid h-8 w-8 place-items-center"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="Test Phase 1 API Entitlement Gate"
                onClick={() => void testModuleBackendGate("google_ads")}
                className="crms-topbar-btn inline-flex items-center gap-1 px-2.5 h-8 text-[11px] font-semibold"
              >
                <Download className="h-3.5 w-3.5 text-[#E41F07]" />
                <span>Test API Gate</span>
              </button>
              {role !== "client_viewer" && (
                <Button size="sm" variant="primary" onClick={() => setNewLeadOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add Lead
                </Button>
              )}
            </div>
          </div>

          {/* Row 1: 4 CRMS KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CrmsKpiCard
              label="Active Pipeline"
              value={formatINR(pipelineVal)}
              delta="+12.5%"
              deltaPositive
              subtext="From Last Week"
              icon={<IndianRupee className="h-4 w-4" />}
              iconBgClass="bg-[#E41F07]"
            />
            <CrmsKpiCard
              label="Synced Leads"
              value={String(visibleLeads.length)}
              delta="+18.2%"
              deltaPositive
              subtext="Meta Lead Ads"
              icon={<Handshake className="h-4 w-4" />}
              iconBgClass="bg-[#3538CD]"
            />
            <CrmsKpiCard
              label="Cost per Qualified Lead"
              value={formatINR(cpql)}
              delta="-8.4%"
              deltaPositive
              subtext="Improved CPQL"
              icon={<Target className="h-4 w-4" />}
              iconBgClass="bg-[#DD2590]"
            />
            <CrmsKpiCard
              label="Lead-to-Deal Rate"
              value={`${leadToDeal}%`}
              delta="+4.1%"
              deltaPositive
              subtext={`Rev: ${formatINR(totalRev)}`}
              icon={<TrendingUp className="h-4 w-4" />}
              iconBgClass="bg-[#0E9384]"
            />
          </div>

          {/* Row 2: Asymmetric Primary Charts (65% / 35%) */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="crms-card lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
                <SectionTitle
                  title="Revenue & Lead Analytics"
                  subtitle={`${formatINR(totalRev)} CRM-Attributed Revenue`}
                />
                <div className="inline-flex rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] p-0.5 text-xs">
                  {(["Weekly", "Monthly", "Yearly"] as const).map((period) => (
                    <button
                      key={period}
                      type="button"
                      onClick={() => setChartPeriod(period)}
                      className={cn(
                        "rounded-[4px] px-3 py-1 font-semibold transition-colors",
                        chartPeriod === period
                          ? "bg-[#E41F07] text-white"
                          : "text-[#707070] hover:text-[#1F2020]"
                      )}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              </div>
              <div className="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[22px] font-bold text-[#1F2020] tabular">{formatINR(totalRev)}</span>
                    <span className="text-xs text-[#707070]">CRM Revenue vs Meta Spend ({formatINR(totalSpend)})</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#454646]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#E41F07]" /> Qualified Leads
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#454646]">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#1ABE17]" /> Speed SLA ≤ {activeOrg.slaMinutes}m
                    </span>
                  </div>
                </div>
                {/* Crisp CRMS Vertical Bar Chart */}
                <div className="grid h-48 grid-cols-7 items-end gap-3 border-b border-dashed border-[#E2E8F0] pb-2 pt-4">
                  {barHeights.map((h, i) => (
                    <div key={barLabels[i]} className="flex h-full flex-col items-center justify-end gap-2">
                      <div className="flex w-full max-w-[30px] flex-1 items-end justify-center rounded-t-[6px] bg-[#F7F8F9]">
                        <div
                          className="w-full rounded-t-[6px] bg-[#E41F07] transition-all"
                          style={{ height: `${h}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-[#707070]">{barLabels[i]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="crms-card lg:col-span-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
                <SectionTitle title="Lead Sources" />
                <button
                  type="button"
                  onClick={() => setActiveView("meta_ads")}
                  aria-label="Open Meta Ads Analyzer"
                  className="crms-topbar-btn grid h-7 w-7 place-items-center"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="p-5">
                <div className="mx-auto my-1 flex justify-center">
                  <svg viewBox="0 0 120 120" className="h-36 w-36">
                    <circle cx="60" cy="60" r="44" fill="none" stroke="#1ABE17" strokeWidth="18" strokeDasharray="160 276" strokeDashoffset="0" />
                    <circle cx="60" cy="60" r="44" fill="none" stroke="#2F80ED" strokeWidth="18" strokeDasharray="60 276" strokeDashoffset="-164" />
                    <circle cx="60" cy="60" r="44" fill="none" stroke="#f9b801" strokeWidth="18" strokeDasharray="34 276" strokeDashoffset="-228" />
                    <circle cx="60" cy="60" r="44" fill="none" stroke="#800080" strokeWidth="18" strokeDasharray="16 276" strokeDashoffset="-266" />
                    <text x="60" y="57" textAnchor="middle" className="fill-[#1F2020] text-[13px] font-bold">58%</text>
                    <text x="60" y="70" textAnchor="middle" className="fill-[#707070] text-[8px]">Meta Ads</text>
                  </svg>
                </div>
                <div className="mt-3 divide-y divide-[#E2E8F0] text-xs">
                  {[
                    ["bg-[#1ABE17]", "Meta Lead Forms", `${totalMetaLeads || 118} Leads`],
                    ["bg-[#2F80ED]", "WhatsApp Inbound", "42 Leads"],
                    ["bg-[#f9b801]", "Direct / Walk-in", "19 Leads"],
                    ["bg-[#800080]", "Referral & Portal", "11 Leads"]
                  ].map(([dot, name, count]) => (
                    <div key={name} className="flex items-center justify-between py-2">
                      <span className="flex items-center gap-2 text-[#5A5B5B]">
                        <span className={cn("h-2.5 w-2.5 rounded-full", dot)} />
                        {name}
                      </span>
                      <span className="font-bold text-[#1F2020] tabular">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Deals Overview + Follow-ups + Priority Leads Table */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="crms-card lg:col-span-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
                <SectionTitle title="Deals Overview" />
                <button
                  type="button"
                  onClick={() => setActiveView("pipeline")}
                  className="crms-topbar-btn grid h-7 w-7 place-items-center"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="p-5">
                <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full">
                  <div className="bg-[#1ABE17] rounded-full" style={{ width: `${Math.max(15, (wonDeals / totalDealsCount) * 100)}%` }} />
                  <div className="bg-[#f9b801] rounded-full" style={{ width: `${Math.max(25, (qualDeals / totalDealsCount) * 100)}%` }} />
                  <div className="bg-[#3538CD] rounded-full" style={{ width: `${Math.max(20, (newDeals / totalDealsCount) * 100)}%` }} />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-[20px] font-bold text-[#1F2020] tabular">{visibleLeads.length}</span>
                  <Badge variant="success">+12.5%</Badge>
                  <span className="text-xs text-[#707070]">Active pipeline deals</span>
                </div>
                <div className="mt-3 divide-y divide-[#E2E8F0] text-xs">
                  <div className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2 text-[#5A5B5B]"><span className="h-2 w-2 rounded-full bg-[#1ABE17]" /> Won Deals</span>
                    <span className="font-semibold text-[#1F2020] tabular">{wonDeals} Deals</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2 text-[#5A5B5B]"><span className="h-2 w-2 rounded-full bg-[#f9b801]" /> Qualified &amp; Proposal</span>
                    <span className="font-semibold text-[#1F2020] tabular">{qualDeals} Deals</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2 text-[#5A5B5B]"><span className="h-2 w-2 rounded-full bg-[#3538CD]" /> New &amp; Contacted</span>
                    <span className="font-semibold text-[#1F2020] tabular">{newDeals} Deals</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2 text-[#5A5B5B]"><span className="h-2 w-2 rounded-full bg-[#E41F07]" /> Follow-ups Due Today</span>
                    <span className="font-semibold text-[#1F2020] tabular">{dueTasks.length} Tasks</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="crms-card overflow-hidden lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
                <SectionTitle title="Recent Leads & Speed-to-Lead Queue" subtitle="Click any row for Lead 360 or trigger WhatsApp / Call" />
                <Button size="xs" onClick={() => setActiveView("leads")}>View All</Button>
              </div>
              <div className="overflow-x-auto p-4">
                <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Lead</th>
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Stage</th>
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Deal Value</th>
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">SLA Status</th>
                      <th className="px-3.5 py-2.5 text-right">Follow-Up</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLeads.slice(0, 5).map((l) => (
                      <tr
                        key={l.id}
                        onClick={() => setSelectedLeadId(l.id)}
                        className="cursor-pointer border-b border-[#E2E8F0] hover:bg-[#FAFBFC]"
                      >
                        <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                          <div className="font-bold text-[#1F2020]">{l.name}</div>
                          <div className="font-mono text-[11px] text-[#707070]">{l.phoneE164} • {l.city}</div>
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                          <Badge variant={l.stage === "Won" ? "success" : "indigo"}>{l.stage}</Badge>
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold text-[#1F2020] tabular">
                          {formatINR(l.dealValue)}
                        </td>
                        <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                          <SlaBadge status={l.slaStatus} text={l.slaText} />
                        </td>
                        <td className="px-3.5 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                          {role === "client_viewer" ? (
                            <Badge>Read-Only</Badge>
                          ) : (
                            <div className="inline-flex gap-1.5">
                              <Button size="xs" variant="whatsapp" onClick={() => setWaLead(l)}>WA</Button>
                              <Button size="xs" onClick={() => setCallLead(l)}>Call</Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Super Admin Dashboard
    if (activeView === "dashboard" && role === "super_admin") {
      const activeOrgs = organizations.filter((o) => o.status === "Active").length;
      const totalOverrides = organizations.reduce((s, o) => s + o.overrides.added.length + o.overrides.revoked.length, 0);
      return (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-[18px] font-bold text-[#1F2020]">Platform Dashboard</h1>
              <p className="text-xs text-[#707070]">Super Admin SaaS governance, tenant isolation &amp; module control</p>
            </div>
            <Button size="sm" variant="primary" onClick={() => setNewOrgOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New Organization
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CrmsKpiCard label="Platform MRR" value="₹4,82,000" delta="+18.4%" subtext="Razorpay Live" icon={<IndianRupee className="h-4 w-4" />} iconBgClass="bg-[#E41F07]" />
            <CrmsKpiCard label="Active Tenants" value={`${activeOrgs} / ${organizations.length}`} delta="+2 Orgs" subtext="Client & Agency" icon={<Building2 className="h-4 w-4" />} iconBgClass="bg-[#3538CD]" />
            <CrmsKpiCard label="Module Overrides" value={String(totalOverrides)} delta="Audited" subtext="Plan-persistent" icon={<SlidersHorizontal className="h-4 w-4" />} iconBgClass="bg-[#DD2590]" />
            <CrmsKpiCard label="API Approvals" value="1 / 3 Live" delta="Phase 0" subtext="Meta Approved" icon={<FileCheck2 className="h-4 w-4" />} iconBgClass="bg-[#0E9384]" />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="crms-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
                <SectionTitle title="Organizations & Effective Entitlements" />
                <Button size="xs" variant="primary" onClick={() => setActiveView("sa_modules")}>Module Overrides</Button>
              </div>
              <div className="overflow-x-auto p-4">
                <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] uppercase text-[#5A5B5B]">
                      <th className="border-r border-[#E2E8F0] px-3 py-2">Organization</th>
                      <th className="border-r border-[#E2E8F0] px-3 py-2">Plan</th>
                      <th className="border-r border-[#E2E8F0] px-3 py-2">Modules</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {organizations.map((o) => {
                      const p = PLANS.find((pl) => pl.id === o.planId) || PLANS[0];
                      const eff = getEffectiveModules(o, PLANS);
                      return (
                        <tr key={o.id} className="border-b border-[#E2E8F0]">
                          <td className="border-r border-[#E2E8F0] px-3 py-2.5">
                            <div className="font-bold text-[#1F2020]">{o.name}</div>
                            <div className="text-[11px] text-[#707070]">{o.type.toUpperCase()}</div>
                          </td>
                          <td className="border-r border-[#E2E8F0] px-3 py-2.5">{p.name}</td>
                          <td className="border-r border-[#E2E8F0] px-3 py-2.5 tabular">
                            {eff.size} enabled {o.overrides.added.length > 0 && <Badge variant="success">+{o.overrides.added.length}</Badge>}
                          </td>
                          <td className="px-3 py-2.5"><Badge variant="success">{o.status}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="crms-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
                <SectionTitle title="Recent Platform Audit Trail" />
                <Button size="xs" onClick={() => setActiveView("sa_audit")}>View All</Button>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {auditLogs.slice(0, 4).map((a, idx) => (
                  <div key={idx} className="px-5 py-3 text-xs">
                    <div className="font-bold text-[#1F2020]">{a.action} — {a.org}</div>
                    <div className="text-[#5A5B5B]">{a.detail}</div>
                    <div className="mt-0.5 text-[11px] text-[#707070]">{a.actor} • {a.time}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Leads Directory
    if (activeView === "leads") {
      const stages = ["All", ...PIPELINE_STAGES];
      const filtered = stageFilter === "All" ? visibleLeads : visibleLeads.filter((l) => l.stage === stageFilter);
      return (
        <div className="space-y-4">
          <div className="crms-card flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="flex gap-1.5 overflow-x-auto">
              {stages.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStageFilter(st)}
                  className={cn(
                    "rounded-[5px] px-3 py-1 text-xs font-semibold whitespace-nowrap",
                    stageFilter === st
                      ? "bg-[#E41F07] text-white"
                      : "bg-[#F7F8F9] text-[#5A5B5B] hover:text-[#1F2020]"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
            {role === "client_viewer" ? (
              <Badge variant="info">Read-only • Bulk export disabled</Badge>
            ) : (
              <div className="flex gap-2">
                <Button size="xs" onClick={() => pushToast("Meta Lead Ads sync up to date", "success")}>
                  Sync Meta Forms
                </Button>
                <Button size="xs" variant="primary" onClick={() => setNewLeadOpen(true)}>
                  + Add Lead
                </Button>
              </div>
            )}
          </div>

          <div className="crms-card overflow-hidden p-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Lead &amp; Phone (E.164)</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Source / Campaign</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Stage &amp; Value</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">Owner &amp; SLA</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2.5">DPDP Consent</th>
                    <th className="px-3.5 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l) => (
                    <tr
                      key={l.id}
                      onClick={() => setSelectedLeadId(l.id)}
                      className="cursor-pointer border-b border-[#E2E8F0] hover:bg-[#FAFBFC]"
                    >
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                        <div className="font-bold text-[#1F2020]">
                          {l.name} {l.duplicateFlag && <Badge variant="warning">Dup</Badge>}
                        </div>
                        <div className="font-mono text-[#5A5B5B]">{l.phoneE164}</div>
                        <div className="text-[11px] text-[#707070]">{l.city}</div>
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                        <div className="font-semibold text-[#1F2020]">{l.campaign}</div>
                        <div className="text-[11px] text-[#707070]">{l.source}</div>
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                        <Badge variant="indigo">{l.stage}</Badge>
                        <div className="mt-1 font-bold tabular">{formatINR(l.dealValue)}</div>
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                        <div className="font-semibold">{l.ownerName}</div>
                        <div className="mt-1"><SlaBadge status={l.slaStatus} text={l.slaText} /></div>
                      </td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                        <Badge variant="success">Recorded</Badge>
                        <div className="mt-0.5 text-[11px] text-[#707070]">{l.consent.capturedAt}</div>
                      </td>
                      <td className="px-3.5 py-2.5 text-right" onClick={(e) => e.stopPropagation()}>
                        {role === "client_viewer" ? (
                          <Button size="xs" onClick={() => setSelectedLeadId(l.id)}>View</Button>
                        ) : (
                          <div className="inline-flex gap-1.5">
                            <Button size="xs" variant="whatsapp" onClick={() => setWaLead(l)}>WA</Button>
                            <Button size="xs" onClick={() => setCallLead(l)}>Call</Button>
                            <Button size="xs" variant="primary" onClick={() => setSelectedLeadId(l.id)}>360</Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    // Pipeline Kanban
    if (activeView === "pipeline") {
      return (
        <div className="space-y-4">
          <div className="crms-card flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[#707070]">
            <span>Pipeline board grouped by stage</span>
            <strong className="text-sm text-[#1F2020] tabular">
              Total Pipeline: {formatINR(visibleLeads.reduce((s, l) => s + l.dealValue, 0))}
            </strong>
          </div>
          <div className="grid auto-cols-[minmax(250px,1fr)] grid-flow-col gap-3.5 overflow-x-auto pb-2">
            {PIPELINE_STAGES.map((stage, idx) => {
              const items = visibleLeads.filter((l) => l.stage === stage);
              const sum = items.reduce((s, l) => s + l.dealValue, 0);
              return (
                <div
                  key={stage}
                  className="flex min-h-[360px] flex-col gap-2.5 rounded-[5px] border border-[#E2E8F0] border-t-[3px] border-t-[#E41F07] bg-white p-3"
                >
                  <div className="border-b border-[#E2E8F0] pb-2">
                    <div className="text-xs font-bold text-[#1F2020]">{stage}</div>
                    <div className="text-[11px] text-[#707070] tabular">{items.length} deals • {formatINR(sum)}</div>
                  </div>
                  {items.map((l) => (
                    <div key={l.id} className="space-y-2 rounded-[5px] border border-[#E2E8F0] bg-[#FAFBFC] p-3">
                      <div className="flex items-start justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedLeadId(l.id)}
                          className="text-left text-xs font-bold text-[#1F2020] hover:text-[#E41F07]"
                        >
                          {l.name}
                        </button>
                        <span className="text-xs font-bold text-[#1F2020] tabular">{formatINR(l.dealValue)}</span>
                      </div>
                      <div className="text-[11px] text-[#707070]">{l.campaign}</div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span>{l.ownerName}</span>
                        <SlaBadge status={l.slaStatus} text={l.slaText} />
                      </div>
                      {role !== "client_viewer" && (
                        <div className="flex justify-between border-t border-[#E2E8F0] pt-2">
                          <Button size="xs" variant="ghost" disabled={idx === 0} onClick={() => void handleMoveStage(l.id, -1)}>← Prev</Button>
                          <Button size="xs" variant="whatsapp" onClick={() => setWaLead(l)}>WA</Button>
                          <Button size="xs" variant="ghost" disabled={idx === PIPELINE_STAGES.length - 1} onClick={() => void handleMoveStage(l.id, 1)}>Next →</Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Follow-ups Due Today
    if (activeView === "followups") {
      return (
        <div className="crms-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
            <SectionTitle title="Follow-ups Due Today" subtitle="Mobile-first outreach task queue" />
            <Badge variant="primary" className="tabular">{orgTasks.filter((t) => !t.done).length} Pending</Badge>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {orgTasks.map((t) => {
              const targetLead = leads.find((l) => l.id === t.leadId);
              return (
                <div key={t.id} className={cn("flex flex-wrap items-center justify-between gap-3 px-5 py-3.5", t.done && "bg-[#F7F8F9] opacity-65")}>
                  <div className="flex items-start gap-2.5">
                    <input type="checkbox" checked={t.done} onChange={() => handleToggleTask(t.id)} className="mt-0.5 h-4 w-4 accent-[#E41F07]" />
                    <div>
                      <div className={cn("text-xs font-bold", t.done && "line-through")}>{t.title}</div>
                      <div className="mt-0.5 text-xs text-[#707070]">
                        Lead: <button type="button" onClick={() => setSelectedLeadId(t.leadId)} className="font-semibold text-[#E41F07] hover:underline">{t.leadName}</button> • {t.owner}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={t.priority === "Urgent" ? "danger" : t.priority === "High" ? "warning" : "neutral"}>{t.due}</Badge>
                    {targetLead && (
                      <>
                        <Button size="xs" variant="whatsapp" onClick={() => setWaLead(targetLead)}>WhatsApp</Button>
                        <Button size="xs" onClick={() => setCallLead(targetLead)}>Log Call</Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // Super Admin Module Governance
    if (activeView === "sa_modules") {
      const targetOrg = organizations.find((o) => o.id === govOrgId) || organizations[0];
      const targetPlan = PLANS.find((p) => p.id === targetOrg.planId) || PLANS[0];
      const targetEff = getEffectiveModules(targetOrg, PLANS);

      return (
        <div className="space-y-4">
          <div className="crms-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex gap-2 text-xs font-semibold">
              {(["overrides", "plan_defaults", "library"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setModTab(tab)}
                  className={cn(
                    "rounded-[5px] px-3 py-1.5",
                    modTab === tab ? "bg-[#E41F07] text-white" : "text-[#707070] hover:bg-[#F7F8F9]"
                  )}
                >
                  {tab === "overrides" ? "Organization Overrides" : tab === "plan_defaults" ? "Plan Defaults" : "Module Library"}
                </button>
              ))}
            </div>
            {modTab === "overrides" && (
              <select
                value={targetOrg.id}
                onChange={(e) => setGovOrgId(e.target.value)}
                className="rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold"
              >
                {organizations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({PLANS.find((p) => p.id === o.planId)?.name})
                  </option>
                ))}
              </select>
            )}
          </div>

          {modTab === "overrides" && (
            <div className="crms-card overflow-hidden p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <SectionTitle
                  title={`Module Access — ${targetOrg.name}`}
                  subtitle="Overrides persist across plan changes and take effect immediately on the backend API"
                />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2">Module</th>
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2">Plan Default</th>
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2">Override</th>
                      <th className="border-r border-[#E2E8F0] px-3.5 py-2">Effective Access</th>
                      <th className="px-3.5 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MODULES.map((m) => {
                      const inPlan = targetPlan.defaultModules.includes(m.id);
                      const added = targetOrg.overrides.added.includes(m.id);
                      const revoked = targetOrg.overrides.revoked.includes(m.id);
                      const enabled = targetEff.has(m.id);
                      return (
                        <tr key={m.id} className="border-b border-[#E2E8F0]">
                          <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                            <div className="font-bold text-[#1F2020]">{m.name}</div>
                            <div className="text-[11px] text-[#707070]">{m.version} • {m.releaseStage}</div>
                          </td>
                          <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                            {inPlan ? <Badge>Included</Badge> : <span className="text-[#707070]">—</span>}
                          </td>
                          <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                            {added ? <Badge variant="success">Granted</Badge> : revoked ? <Badge variant="danger">Revoked</Badge> : <span className="text-[#707070]">None</span>}
                          </td>
                          <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">
                            <Badge variant={enabled ? "success" : "danger"}>{enabled ? "ENABLED" : "BLOCKED"}</Badge>
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            {enabled ? (
                              <Button size="xs" variant="danger" onClick={() => setOverrideTarget({ org: targetOrg, mod: m, action: "revoke" })}>
                                Revoke
                              </Button>
                            ) : (
                              <Button size="xs" variant="primary" onClick={() => setOverrideTarget({ org: targetOrg, mod: m, action: "grant" })}>
                                Grant Override
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {modTab === "plan_defaults" && (
            <div className="crms-card overflow-hidden p-4">
              <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Plan</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Price</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Seats</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">AI Limit</th>
                    <th className="px-3.5 py-2">Default Modules</th>
                  </tr>
                </thead>
                <tbody>
                  {PLANS.map((p) => (
                    <tr key={p.id} className="border-b border-[#E2E8F0]">
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{p.name}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{p.price}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{p.seats}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{p.aiAllowance}/mo</td>
                      <td className="px-3.5 py-2.5"><div className="flex flex-wrap gap-1">{p.defaultModules.map((m) => <Badge key={m}>{m}</Badge>)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {modTab === "library" && (
            <div className="crms-card overflow-hidden p-4">
              <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Module</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Version</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Stage</th>
                    <th className="px-3.5 py-2">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {MODULES.map((m) => (
                    <tr key={m.id} className="border-b border-[#E2E8F0]">
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{m.name}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-mono">{m.version}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant={m.releaseStage === "MVP v1" ? "success" : "info"}>{m.releaseStage}</Badge></td>
                      <td className="px-3.5 py-2.5 text-[#5A5B5B]">{m.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    // Remaining CRMS-styled views
    if (activeView === "assignment_sla") {
      const rules = ASSIGNMENT_RULES.filter((r) => r.orgId === activeOrg.id);
      const list = rules.length ? rules : ASSIGNMENT_RULES;
      return (
        <div className="crms-card overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle title="Lead Assignment Rules & SLA Policy" subtitle={`Target first response: ${activeOrg.slaMinutes} minutes`} />
            <Button size="xs" variant="primary" onClick={() => pushToast("Assignment rule builder ready", "info")}>+ New Rule</Button>
          </div>
          <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Rule</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Condition</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Strategy</th>
                <th className="px-3.5 py-2">SLA</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r, i) => (
                <tr key={r.id} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">#{i + 1} {r.name}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-mono">{r.match}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{r.strategy}</td>
                  <td className="px-3.5 py-2.5 tabular"><Badge variant="success">{r.slaMin} mins</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "meta_ads") {
      const totalSpend = orgCampaigns.reduce((s, c) => s + c.spend, 0);
      const totalLeads = orgCampaigns.reduce((s, c) => s + c.leads, 0);
      const totalQual = orgCampaigns.reduce((s, c) => s + c.qualifiedLeads, 0);
      const totalRev = orgCampaigns.reduce((s, c) => s + c.crmRevenue, 0);
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CrmsKpiCard label="Meta Spend" value={formatINR(totalSpend)} delta="Live Sync" subtext={activeOrg.metaSyncFreshness} icon={<Megaphone className="h-4 w-4" />} iconBgClass="bg-[#E41F07]" />
            <CrmsKpiCard label="Synced Leads" value={String(totalLeads)} delta={formatINR(totalLeads ? Math.round(totalSpend / totalLeads) : 0)} subtext="Avg CPL" icon={<Users className="h-4 w-4" />} iconBgClass="bg-[#3538CD]" />
            <CrmsKpiCard label="Cost per Qualified Lead" value={formatINR(totalQual ? Math.round(totalSpend / totalQual) : 0)} delta={`${totalQual} Qual`} subtext="CRM Verified" icon={<Target className="h-4 w-4" />} iconBgClass="bg-[#DD2590]" />
            <CrmsKpiCard label="CRM Revenue" value={formatINR(totalRev)} delta={`${totalSpend ? (totalRev / totalSpend).toFixed(1) : "0"}x`} subtext="Attributed ROAS" icon={<IndianRupee className="h-4 w-4" />} iconBgClass="bg-[#0E9384]" />
          </div>

          <div className="crms-card overflow-hidden p-4">
            <div className="mb-3 flex items-center justify-between">
              <SectionTitle title="Meta Campaign Attribution" />
              <Button size="xs" onClick={() => pushToast("Meta campaign insights synced", "success")}>Refresh Sync</Button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Campaign</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Spend</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Leads (CPL)</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Qualified (CPQL)</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">CRM Revenue</th>
                    <th className="px-3.5 py-2">Health</th>
                  </tr>
                </thead>
                <tbody>
                  {orgCampaigns.map((c) => (
                    <tr key={c.id} className="border-b border-[#E2E8F0]">
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{c.name}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{formatINR(c.spend)}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{c.leads} ({formatINR(Math.round(c.spend / Math.max(1, c.leads)))})</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{c.qualifiedLeads} ({formatINR(Math.round(c.spend / Math.max(1, c.qualifiedLeads)))})</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold text-[#179f14] tabular">{formatINR(c.crmRevenue)}</td>
                      <td className="px-3.5 py-2.5"><Badge variant={c.fatigue === "Healthy" ? "success" : "warning"}>{c.fatigue}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === "google_ads") {
      return (
        <div className="crms-card overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle title="Google Ads Analyzer (v1.1)" subtitle="Independent module • MCC-884-210" />
            <Badge variant="success">Unlocked</Badge>
          </div>
          <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Campaign</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Type</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Spend</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Quality Score</th>
                <th className="px-3.5 py-2">CRM Revenue</th>
              </tr>
            </thead>
            <tbody>
              {GOOGLE_CAMPAIGNS.map((g) => (
                <tr key={g.id} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{g.name}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge>{g.type}</Badge></td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{formatINR(g.spend)}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant="indigo">{g.qualityScore}</Badge></td>
                  <td className="px-3.5 py-2.5 font-bold text-[#179f14] tabular">{formatINR(g.crmRevenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "whatsapp_log" || activeView === "call_log") {
      return (
        <div className="space-y-4">
          {activeView === "whatsapp_log" && (
            <div className="crms-card p-4">
              <div className="mb-3 flex items-center justify-between">
                <SectionTitle title="WhatsApp Click-to-Chat Templates" />
                <Badge variant="whatsapp">{WHATSAPP_TEMPLATES.length} Ready</Badge>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {WHATSAPP_TEMPLATES.map((t) => (
                  <div key={t.id} className="rounded-[5px] border border-[#E2E8F0] bg-[#FAFBFC] p-3 text-xs">
                    <div className="mb-1 font-bold">{t.name}</div>
                    <p className="text-[#707070]">{t.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="crms-card overflow-hidden p-4">
            <SectionTitle title={activeView === "whatsapp_log" ? "Quick WhatsApp Queue" : "One-Tap Call Queue"} />
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Lead</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">E.164 Phone</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">SLA</th>
                    <th className="px-3.5 py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleLeads.map((l) => (
                    <tr key={l.id} className="border-b border-[#E2E8F0]">
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{l.name}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-mono">{l.phoneE164}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><SlaBadge status={l.slaStatus} text={l.slaText} /></td>
                      <td className="px-3.5 py-2.5 text-right">
                        {activeView === "whatsapp_log" ? (
                          <Button size="xs" variant="whatsapp" onClick={() => setWaLead(l)}>Send WhatsApp</Button>
                        ) : (
                          <Button size="xs" variant="primary" onClick={() => setCallLead(l)}>Log Call</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === "ai_assistant") {
      const clampedPct = Math.min(100, aiPct);
      return (
        <div className="space-y-4">
          {role !== "super_admin" && (
            <div className="crms-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle title={`AI Monthly Allowance — ${activeOrg.name}`} subtitle="Alerts trigger at 80%, 90%, and 100%" />
                <Badge variant={aiPct >= 90 ? "danger" : aiPct >= 80 ? "warning" : "success"} className="tabular">
                  {activeOrg.aiUsed} / {activePlan.aiAllowance} ({aiPct}%)
                </Badge>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F7F8F9]">
                <div
                  className={cn("h-full rounded-full", aiPct >= 90 ? "bg-[#EF1E1E]" : aiPct >= 80 ? "bg-[#f9b801]" : "bg-[#E41F07]")}
                  style={{ width: `${clampedPct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="xs" variant="primary" onClick={() => handleRunAi("Lead Summary", 2)}>Run Lead Summary (2)</Button>
                <Button size="xs" onClick={() => handleRunAi("Meta Campaign Insight", 5)}>Run Campaign Insight (5)</Button>
              </div>
            </div>
          )}

          <div className="crms-card overflow-hidden p-4">
            <SectionTitle title="AI Usage & Cost Ledger" />
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Time</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Organization</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Feature</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Model</th>
                    <th className="border-r border-[#E2E8F0] px-3.5 py-2">Cost</th>
                    <th className="px-3.5 py-2">Units</th>
                  </tr>
                </thead>
                <tbody>
                  {aiLedger.map((row, idx) => (
                    <tr key={idx} className="border-b border-[#E2E8F0]">
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{row.time}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{row.org}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{row.feature}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-mono">{row.model}</td>
                      <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{row.costInr}</td>
                      <td className="px-3.5 py-2.5 tabular">{row.units}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (activeView === "team_roles") {
      const members = TEAM_MEMBERS.filter((m) => m.orgId === activeOrg.id);
      return (
        <div className="crms-card overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle title={`Employees & Roles (${members.length}/${activePlan.seats})`} />
            <Button size="xs" variant="primary" onClick={() => pushToast("Invite respects seat limit", "info")}>+ Invite Employee</Button>
          </div>
          <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Name</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Role</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Team</th>
                <th className="px-3.5 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{m.name}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant="indigo">{m.role}</Badge></td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{m.team}</td>
                  <td className="px-3.5 py-2.5"><Badge variant="success">{m.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "dpdp_privacy") {
      const reqs = role === "super_admin" ? dpdpRequests : dpdpRequests.filter((r) => r.orgName === activeOrg.name);
      return (
        <div className="crms-card overflow-hidden p-4">
          <SectionTitle title="DPDP Act 2023 — Data Subject Requests" subtitle="India data residency (AWS Mumbai ap-south-1)" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">ID</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Organization</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Principal</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Type</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Status</th>
                  <th className="px-3.5 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {reqs.map((r) => (
                  <tr key={r.id} className="border-b border-[#E2E8F0]">
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-mono">{r.id}</td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{r.orgName}</td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{r.person}</td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge>{r.type}</Badge></td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant={r.status === "Completed" ? "success" : "warning"}>{r.status}</Badge></td>
                    <td className="px-3.5 py-2.5 text-right">
                      {r.status !== "Completed" ? (
                        <Button
                          size="xs"
                          variant="primary"
                          onClick={() => {
                            setDpdpRequests((prev) =>
                              prev.map((x) => (x.id === r.id ? { ...x, status: "Completed", sla: "Closed just now" } : x))
                            );
                            pushToast(`DPDP request ${r.id} completed`, "success");
                          }}
                        >
                          Process
                        </Button>
                      ) : (
                        <span className="text-[#707070]">Archived</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (activeView === "billing") {
      return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.filter((p) => p.id !== "trial").map((p) => (
            <div
              key={p.id}
              className={cn(
                "crms-card flex flex-col justify-between p-4",
                p.id === activeOrg.planId && "border-[#E41F07] ring-1 ring-[#E41F07]"
              )}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1F2020]">{p.name}</h3>
                  {p.id === activeOrg.planId && <Badge variant="primary">Active</Badge>}
                </div>
                <div className="text-xl font-bold text-[#1F2020] tabular">{p.price}</div>
                <div className="text-xs text-[#707070]">{p.seats} seats • {p.adAccounts} ad accounts • {p.aiAllowance} AI/mo</div>
                <div className="flex flex-wrap gap-1 pt-1">{p.defaultModules.map((m) => <Badge key={m}>{m}</Badge>)}</div>
              </div>
              <Button
                className="mt-4 w-full"
                size="sm"
                variant={p.id === activeOrg.planId ? "secondary" : "primary"}
                onClick={async () => {
                  await fetch("/api/v1/billing/plan", {
                    method: "POST",
                    headers: apiHeaders(),
                    body: JSON.stringify({ organizationId: activeOrg.id, planId: p.id })
                  });
                  await syncFromServer();
                  pushToast(`Plan switched to ${p.name} (overrides preserved)`, "success");
                }}
              >
                {p.id === activeOrg.planId ? "Current Plan" : "Select via Razorpay"}
              </Button>
            </div>
          ))}
        </div>
      );
    }

    if (activeView === "agency_clients" || activeView === "sa_agencies") {
      const clients = organizations.filter((o) => o.parentOrganizationId === "org_agency");
      return (
        <div className="crms-card overflow-hidden p-4">
          <SectionTitle title="Agency Client Organizations" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Client</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Industry</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Plan</th>
                  <th className="px-3.5 py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-b border-[#E2E8F0]">
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{c.name}</td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{c.industry}</td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant="indigo">{PLANS.find((p) => p.id === c.planId)?.name}</Badge></td>
                    <td className="px-3.5 py-2.5 text-right">
                      <Button size="xs" variant="primary" onClick={() => { setOrgId(c.id); setActiveView("dashboard"); }}>
                        Switch Workspace
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (activeView === "client_portal_access") {
      const clients = organizations.filter((o) => o.parentOrganizationId === "org_agency");
      return (
        <div className="crms-card overflow-hidden p-4">
          <SectionTitle title="Read-Only Client Portal Access" />
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Client</th>
                  <th className="border-r border-[#E2E8F0] px-3.5 py-2">Contact</th>
                  <th className="px-3.5 py-2 text-right">Preview</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} className="border-b border-[#E2E8F0]">
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{c.name}</td>
                    <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{c.ownerEmail}</td>
                    <td className="px-3.5 py-2.5 text-right">
                      <Button size="xs" onClick={() => { setRole("client_viewer"); setOrgId(c.id); setActiveView("dashboard"); }}>
                        Preview Portal
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (activeView === "sa_orgs") {
      return (
        <div className="crms-card overflow-hidden p-4">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle title="Tenant Organizations" />
            <Button size="xs" variant="primary" onClick={() => setNewOrgOpen(true)}>+ Create Organization</Button>
          </div>
          <table className="w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Organization</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Type</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Plan</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Status</th>
                <th className="px-3.5 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((o) => (
                <tr key={o.id} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{o.name}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge>{o.type}</Badge></td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{PLANS.find((p) => p.id === o.planId)?.name}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant={o.status === "Active" ? "success" : "danger"}>{o.status}</Badge></td>
                  <td className="px-3.5 py-2.5 text-right">
                    <Button size="xs" variant="primary" onClick={() => { setGovOrgId(o.id); setModTab("overrides"); setActiveView("sa_modules"); }}>
                      Manage Modules
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "sa_approvals") {
      return (
        <div className="crms-card overflow-hidden p-4">
          <SectionTitle title="API Approval Status (Phase 0)" />
          <table className="mt-3 w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Provider</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Scope</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Status</th>
                <th className="px-3.5 py-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {API_APPROVALS.map((a) => (
                <tr key={a.provider} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{a.provider}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-mono">{a.scope}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant={a.status.includes("Approved") ? "success" : "warning"}>{a.status}</Badge></td>
                  <td className="px-3.5 py-2.5 text-[#5A5B5B]">{a.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "sa_audit") {
      return (
        <div className="crms-card overflow-hidden p-4">
          <SectionTitle title="Tamper-Evident Audit Logs" />
          <table className="mt-3 w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Time</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Actor</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Org</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Action</th>
                <th className="px-3.5 py-2">Detail &amp; Reason</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((a, idx) => (
                <tr key={idx} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{a.time}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{a.actor}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5">{a.org}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5"><Badge variant="primary">{a.action}</Badge></td>
                  <td className="px-3.5 py-2.5">{a.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "sa_plans") {
      return (
        <div className="crms-card overflow-hidden p-4">
          <SectionTitle title="Subscription Plans" />
          <table className="mt-3 w-full border-collapse border border-[#E2E8F0] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F7F8F9] text-[11px] font-bold uppercase text-[#5A5B5B]">
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Plan</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Price</th>
                <th className="border-r border-[#E2E8F0] px-3.5 py-2">Seats</th>
                <th className="px-3.5 py-2">Default Modules</th>
              </tr>
            </thead>
            <tbody>
              {PLANS.map((p) => (
                <tr key={p.id} className="border-b border-[#E2E8F0]">
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 font-bold">{p.name}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{p.price}</td>
                  <td className="border-r border-[#E2E8F0] px-3.5 py-2.5 tabular">{p.seats}</td>
                  <td className="px-3.5 py-2.5"><div className="flex flex-wrap gap-1">{p.defaultModules.map((m) => <Badge key={m}>{m}</Badge>)}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (activeView === "sa_revenue") {
      return (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <CrmsKpiCard label="MRR (India Razorpay)" value="₹4,82,000" delta="+18.4%" subtext="38 workspaces" icon={<IndianRupee className="h-4 w-4" />} iconBgClass="bg-[#E41F07]" />
          <CrmsKpiCard label="Trial Conversion" value="34.2%" delta="+4.2%" subtext="14-day cohort" icon={<TrendingUp className="h-4 w-4" />} iconBgClass="bg-[#3538CD]" />
          <CrmsKpiCard label="AI Gross Margin" value="78.5%" delta="Healthy" subtext="Ledger tracked" icon={<Bot className="h-4 w-4" />} iconBgClass="bg-[#0E9384]" />
        </div>
      );
    }

    return (
      <div className="crms-card p-5 space-y-3">
        <SectionTitle title="Workflow Automation (v1.1)" />
        <div className="flex items-center justify-between rounded-[5px] border border-[#E2E8F0] p-3 text-xs">
          <div><strong>SLA Breach Escalation</strong><div className="text-[#707070]">Trigger: Lead uncontacted &gt;4m → Notify Team Manager</div></div>
          <Badge variant="success">Active</Badge>
        </div>
      </div>
    );
  };

  return (
    <div className={cn("flex min-h-screen flex-col bg-[#F7F8F9]", viewport === "mobile" && "items-center bg-slate-200 py-5 px-3")}>
      <div
        className={cn(
          "relative flex w-full flex-1 bg-[#F7F8F9]",
          viewport === "mobile" &&
            "h-[800px] max-w-[390px] flex-none overflow-hidden rounded-[22px] border-4 border-[#1F2020] shadow-2xl"
        )}
      >
        {drawerOpen && (
          <div
            className={cn("fixed inset-0 z-30 bg-slate-900/40", viewport === "mobile" && "absolute")}
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* CRMS Light White Sidebar */}
        <aside
          className={cn(
            "z-40 flex shrink-0 flex-col border-r border-[#E8E8E8] bg-white transition-all",
            sidebarCollapsed && viewport !== "mobile" ? "w-[70px]" : "w-[240px]",
            viewport === "mobile"
              ? cn("absolute inset-y-0 left-0", drawerOpen ? "translate-x-0" : "-translate-x-full")
              : cn("fixed inset-y-0 left-0 md:static md:translate-x-0", drawerOpen ? "translate-x-0" : "-translate-x-full")
          )}
        >
          <div className="flex h-[56px] items-center justify-between border-b border-[#E8E8E8] px-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] bg-[#E41F07] font-extrabold text-white">
                U
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="text-[15px] font-extrabold tracking-tight text-[#1F2020]">CRMS</div>
                  <div className="truncate text-[10.5px] text-[#707070]">{sidebarConfig.tenantLabel}</div>
                </div>
              )}
            </div>
            {viewport !== "mobile" && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                title="Toggle sidebar"
                className="hidden h-7 w-7 place-items-center rounded border border-[#E8E8E8] text-[#707070] hover:bg-[#F7F8F9] md:grid"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="rounded p-1 text-[#707070] hover:bg-[#F7F8F9] md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3.5">
            {sidebarConfig.groups.map((g) => (
              <div key={g.title}>
                {!sidebarCollapsed && (
                  <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#707070]">
                    {g.title}
                  </div>
                )}
                <div className="space-y-1">
                  {g.items.map((item) => {
                    const active = activeView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => {
                          setActiveView(item.id);
                          setDrawerOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-[5px] px-2 py-1.5 text-left text-[13px] transition-colors",
                          active
                            ? "bg-[#fde9e9] font-semibold text-[#E41F07]"
                            : "text-[#454646] hover:bg-[#F7F8F9] hover:text-[#1F2020]"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={cn(
                              "grid h-7 w-7 shrink-0 place-items-center rounded-[5px]",
                              active ? "bg-[#E41F07] text-white" : "bg-[#F7F8F9] text-[#5A5B5B]"
                            )}
                          >
                            {NAV_ICONS[item.id] || <LayoutDashboard className="h-4 w-4" />}
                          </span>
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </span>
                        {!sidebarCollapsed && item.tag && (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                              item.tagType === "new"
                                ? "bg-[#e8f9e8] text-[#179f14]"
                                : item.tagType === "lock"
                                ? "bg-[#fef8e6] text-[#b38300]"
                                : "bg-[#F7F8F9] text-[#5A5B5B]"
                            )}
                          >
                            {item.tag}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {!sidebarCollapsed && (
            <div className="border-t border-[#E8E8E8] px-4 py-2.5 text-[11px] text-[#707070] flex items-center justify-between">
              <span>{sidebarConfig.roleLabel}</span>
              <span className="font-mono text-[10px]">ap-south-1</span>
            </div>
          )}
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* CRMS 56px White Topbar */}
          <header className="flex h-[56px] items-center justify-between gap-3 border-b border-[#E8E8E8] bg-white px-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open menu"
                className={cn(
                  "crms-topbar-btn grid h-8 w-8 place-items-center",
                  viewport === "desktop" && "md:hidden"
                )}
              >
                <Menu className="h-4 w-4" />
              </button>

              {viewport !== "mobile" && (
                <div className="hidden items-center justify-between gap-2 rounded-[6px] border border-[#E8E8E8] bg-[#FAFBFC] px-3 py-1.5 sm:flex w-64">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Search className="h-3.5 w-3.5 text-[#707070]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Keyword"
                      className="w-full bg-transparent text-xs text-[#1F2020] outline-none placeholder:text-[#707070]"
                    />
                  </div>
                  <span className="rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#707070]">⌘K</span>
                </div>
              )}
              {viewport === "mobile" && (
                <span className="truncate text-sm font-bold text-[#1F2020]">{pageTitle}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {role !== "super_admin" && (
                <select
                  aria-label="Workspace selector"
                  value={activeOrg.id}
                  onChange={(e) => setOrgId(e.target.value)}
                  className="hidden rounded-[6px] border border-[#E8E8E8] bg-[#F7F8F9] px-2.5 py-1.5 text-xs font-semibold text-[#1F2020] sm:block"
                >
                  {orgOptions.map((o) => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              )}

              <select
                aria-label="Role view"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="rounded-[6px] border border-[#E8E8E8] bg-[#F7F8F9] px-2 py-1.5 text-xs font-semibold text-[#1F2020]"
              >
                <option value="super_admin">Super Admin</option>
                <option value="agency_admin">Agency Admin</option>
                <option value="client_admin">Client Admin</option>
                <option value="employee">Employee PWA</option>
                <option value="client_viewer">Client Viewer</option>
              </select>

              {viewport !== "mobile" && (
                <select
                  aria-label="QA state"
                  value={qaState}
                  onChange={(e) => setQaState(e.target.value as QaUiState)}
                  className="hidden rounded-[6px] border border-[#E8E8E8] bg-[#F7F8F9] px-2 py-1.5 text-xs text-[#454646] lg:block"
                >
                  <option value="normal">Live Data</option>
                  <option value="loading">Loading</option>
                  <option value="empty">Empty</option>
                  <option value="denied">Denied (403)</option>
                  <option value="quota">Quota Limit</option>
                </select>
              )}

              {/* Quick Action Soft-Tinted Icon Tiles (CRMS style) */}
              {role !== "client_viewer" && (
                <button
                  type="button"
                  title={role === "super_admin" ? "New Organization" : "Add Lead"}
                  onClick={() => (role === "super_admin" ? setNewOrgOpen(true) : setNewLeadOpen(true))}
                  className="grid h-8 w-8 place-items-center rounded-[6px] border border-[#cfe9e6] bg-[#EBF2F1] text-[#0E9384] hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                title={viewport === "desktop" ? "Mobile PWA Preview" : "Desktop View"}
                onClick={() => setViewport((v) => (v === "desktop" ? "mobile" : "desktop"))}
                className="hidden h-8 w-8 place-items-center rounded-[6px] border border-[#d7d7f5] bg-[#EAEDF7] text-[#3538CD] sm:grid"
              >
                {viewport === "desktop" ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
              </button>

              <button
                type="button"
                title="Notifications"
                onClick={() => pushToast(`${orgTasks.filter((t) => !t.done).length} follow-up tasks pending`, "info")}
                className="crms-topbar-btn relative hidden h-8 w-8 place-items-center sm:grid"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E41F07]" />
              </button>

              <div className="relative grid h-8 w-8 place-items-center rounded-[6px] border border-[#E8E8E8] bg-[#fde9e9] text-xs font-bold text-[#E41F07]">
                {role === "super_admin" ? "SA" : role === "employee" ? "AS" : "VM"}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1ABE17]" />
              </div>
            </div>
          </header>

          {role === "client_viewer" && (
            <div className="border-b border-[#c4dbfa] bg-[#eaf2fd] px-5 py-2 text-xs text-[#2972d5]">
              <strong>Read-Only Client Portal:</strong> Viewing {activeOrg.name} leads and Meta reports. Edits and exports are blocked by backend RBAC.
            </div>
          )}
          {role !== "super_admin" && role !== "client_viewer" && effectiveModules.has("ai_assistant") && aiPct >= 80 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#fce39c] bg-[#fef8e6] px-5 py-2 text-xs text-[#8a6500]">
              <span>
                <strong>AI Allowance Alert ({aiPct}%):</strong> {activeOrg.aiUsed}/{activePlan.aiAllowance} actions used on {activePlan.name}.
              </span>
              <Button size="xs" onClick={() => setActiveView("ai_assistant")}>View Ledger</Button>
            </div>
          )}

          <main className="flex-1 overflow-y-auto p-5">{renderMainContent()}</main>

          {/* Footer */}
          <footer className="hidden items-center justify-between border-t border-[#E8E8E8] bg-white px-5 py-2.5 text-xs text-[#707070] sm:flex">
            <span>Copyright © 2026 Universal CRM SaaS • Phase 1 Foundation Active</span>
            <span>AWS Mumbai (ap-south-1) • Tenant RLS Enabled</span>
          </footer>

          {/* Mobile PWA Bottom Bar */}
          <nav className={cn("flex justify-around border-t border-[#E8E8E8] bg-white py-1.5", viewport === "desktop" && "md:hidden")}>
            {[
              { id: "dashboard", label: "Home" },
              { id: "followups", label: "Today" },
              { id: "leads", label: "Leads" },
              { id: "pipeline", label: "Deals" },
              { id: "ai_assistant", label: "AI" }
            ]
              .filter((i) => sidebarConfig.groups.some((g) => g.items.some((gi) => gi.id === i.id)))
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={cn(
                    "rounded px-2.5 py-1 text-[11px] font-semibold",
                    activeView === item.id ? "text-[#E41F07]" : "text-[#707070]"
                  )}
                >
                  {item.label}
                </button>
              ))}
          </nav>
        </div>
      </div>

      <LeadDrawer
        lead={selectedLead}
        isReadOnly={role === "client_viewer"}
        onClose={() => setSelectedLeadId(null)}
        onOpenWhatsApp={(l) => setWaLead(l)}
        onOpenCall={(l) => setCallLead(l)}
        onChangeStage={handleChangeLeadStage}
        onRefreshAi={() => handleRunAi("Lead Summary", 2)}
      />

      {newLeadOpen && (
        <NewLeadModal
          org={activeOrg}
          existingLeads={leads}
          onClose={() => setNewLeadOpen(false)}
          onCreate={async (data) => {
            const res = await fetch("/api/v1/leads", {
              method: "POST",
              headers: apiHeaders(),
              body: JSON.stringify(data)
            });
            if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              pushToast(err.message || "Create blocked", "warning");
              return;
            }
            setNewLeadOpen(false);
            await syncFromServer();
            pushToast(`Lead ${data.name} created (${data.phoneE164})`, "success");
          }}
        />
      )}

      {waLead && (
        <WhatsAppModal
          lead={waLead}
          org={activeOrg}
          onClose={() => setWaLead(null)}
          onLogSent={handleLogWhatsApp}
        />
      )}

      {callLead && (
        <CallLogModal
          lead={callLead}
          onClose={() => setCallLead(null)}
          onSave={handleSaveCallLog}
        />
      )}

      {overrideTarget && (
        <OverrideModal
          org={overrideTarget.org}
          mod={overrideTarget.mod}
          action={overrideTarget.action}
          onClose={() => setOverrideTarget(null)}
          onConfirm={handleConfirmOverride}
        />
      )}

      {newOrgOpen && (
        <NewOrgModal
          onClose={() => setNewOrgOpen(false)}
          onCreate={async (data) => {
            const res = await fetch("/api/v1/super-admin/organizations", {
              method: "POST",
              headers: apiHeaders(),
              body: JSON.stringify(data)
            });
            if (!res.ok) {
              const err = await res.json().catch(() => ({}));
              pushToast(err.message || "Create org denied", "warning");
              return;
            }
            setNewOrgOpen(false);
            await syncFromServer();
            pushToast(`Organization ${data.name} provisioned`, "success");
          }}
        />
      )}

      <div className="fixed bottom-4 right-4 z-50 flex max-w-xs flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "rounded-[5px] border border-[#E2E8F0] border-l-4 bg-white px-3.5 py-2.5 text-xs font-medium text-[#1F2020] shadow-lg",
              t.variant === "success"
                ? "border-l-[#1ABE17]"
                : t.variant === "warning"
                ? "border-l-[#f9b801]"
                : "border-l-[#E41F07]"
            )}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
