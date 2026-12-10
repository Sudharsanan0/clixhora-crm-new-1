export type UserRole =
  | "super_admin"
  | "agency_admin"
  | "client_admin"
  | "employee"
  | "client_viewer";

export type QaUiState = "normal" | "loading" | "empty" | "denied" | "quota";

export type ModuleId =
  | "core_crm"
  | "lead_assignment"
  | "meta_ads"
  | "whatsapp_calls"
  | "ai_assistant"
  | "google_ads"
  | "automation"
  | "agency_portal";

export interface Plan {
  id: string;
  name: string;
  price: string;
  aiAllowance: number;
  seats: number;
  adAccounts: number;
  clientWorkspaces: number;
  defaultModules: ModuleId[];
}

export interface ModuleDefinition {
  id: ModuleId;
  name: string;
  version: string;
  category: string;
  releaseStage: "MVP v1" | "v1.1";
  description: string;
}

export interface Organization {
  id: string;
  name: string;
  industry: string;
  type: "standard" | "agency";
  parentOrganizationId: string | null;
  planId: string;
  status: "Active" | "Suspended";
  billingState: string;
  ownerName: string;
  ownerEmail: string;
  seatsUsed: number;
  aiUsed: number;
  slaMinutes: number;
  metaSyncFreshness: string;
  overrides: {
    added: ModuleId[];
    revoked: ModuleId[];
  };
}

export interface LeadLog {
  type: "meta" | "whatsapp" | "call";
  by: string;
  time: string;
  text: string;
}

export interface Lead {
  id: string;
  orgId: string;
  name: string;
  phoneRaw: string;
  phoneE164: string;
  email: string;
  company: string;
  city: string;
  source: string;
  campaign: string;
  adSet: string;
  formName: string;
  stage: string;
  dealValue: number;
  ownerId: string;
  ownerName: string;
  slaStatus: "met" | "warning" | "breached";
  slaText: string;
  createdAt: string;
  duplicateFlag: boolean;
  consent: {
    purpose: string;
    noticeShown: string;
    capturedAt: string;
  };
  aiSummary: string;
  nextBestAction: string;
  logs: LeadLog[];
}

export interface TaskItem {
  id: string;
  orgId: string;
  leadId: string;
  leadName: string;
  title: string;
  due: string;
  priority: "Urgent" | "High" | "Medium";
  owner: string;
  done: boolean;
}

export interface MetaCampaign {
  id: string;
  orgId: string;
  name: string;
  status: string;
  placement: string;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  qualifiedLeads: number;
  dealsWon: number;
  crmRevenue: number;
  fatigue: string;
  aiInsight: string;
}

export interface SidebarNavItem {
  id: string;
  label: string;
  tag?: string;
  tagType?: "new" | "count" | "lock";
}

export interface SidebarGroup {
  title: string;
  items: SidebarNavItem[];
}
