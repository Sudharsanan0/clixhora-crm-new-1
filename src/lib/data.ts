import type {
  Lead,
  MetaCampaign,
  ModuleDefinition,
  Organization,
  Plan,
  TaskItem
} from "./types";

export const PLANS: Plan[] = [
  {
    id: "trial",
    name: "14-Day Trial",
    price: "₹0 / 14 days",
    aiAllowance: 100,
    seats: 5,
    adAccounts: 2,
    clientWorkspaces: 0,
    defaultModules: ["core_crm", "lead_assignment", "meta_ads", "whatsapp_calls", "ai_assistant"]
  },
  {
    id: "starter",
    name: "Starter",
    price: "₹799 / mo",
    aiAllowance: 250,
    seats: 3,
    adAccounts: 1,
    clientWorkspaces: 0,
    defaultModules: ["core_crm", "meta_ads", "whatsapp_calls", "ai_assistant"]
  },
  {
    id: "growth",
    name: "Growth",
    price: "₹2,999 / mo",
    aiAllowance: 1000,
    seats: 12,
    adAccounts: 4,
    clientWorkspaces: 0,
    defaultModules: ["core_crm", "lead_assignment", "meta_ads", "whatsapp_calls", "ai_assistant"]
  },
  {
    id: "professional",
    name: "Professional",
    price: "₹7,999 / mo",
    aiAllowance: 3000,
    seats: 30,
    adAccounts: 10,
    clientWorkspaces: 0,
    defaultModules: ["core_crm", "lead_assignment", "meta_ads", "whatsapp_calls", "ai_assistant", "google_ads", "automation"]
  },
  {
    id: "agency",
    name: "Agency",
    price: "₹4,999 + ₹999/client",
    aiAllowance: 5000,
    seats: 40,
    adAccounts: 25,
    clientWorkspaces: 10,
    defaultModules: ["core_crm", "lead_assignment", "meta_ads", "whatsapp_calls", "ai_assistant", "agency_portal"]
  }
];

export const MODULES: ModuleDefinition[] = [
  {
    id: "core_crm",
    name: "Core CRM",
    version: "v1.1.4",
    category: "Core",
    releaseStage: "MVP v1",
    description: "Leads, contacts, companies, deals, pipelines, tasks, E.164 phone de-duplication, DPDP consent capture."
  },
  {
    id: "lead_assignment",
    name: "Lead Assignment & SLA",
    version: "v1.1.0",
    category: "Workspace",
    releaseStage: "MVP v1",
    description: "Round-robin, source/campaign/location routing and Speed-to-Lead first-response SLA timers."
  },
  {
    id: "meta_ads",
    name: "Meta Ads Analyzer",
    version: "v1.1.2",
    category: "Marketing",
    releaseStage: "MVP v1",
    description: "Lead Ads instant sync, CPL, Cost per Qualified Lead, Lead-to-Deal rate and CRM revenue attribution."
  },
  {
    id: "whatsapp_calls",
    name: "WhatsApp & Call Log",
    version: "v1.1.1",
    category: "Communication",
    releaseStage: "MVP v1",
    description: "WhatsApp click-to-chat with templates, conversation logging and one-tap mobile call logging."
  },
  {
    id: "ai_assistant",
    name: "AI Assistant (Fixed Allowance)",
    version: "v1.0.8",
    category: "AI",
    releaseStage: "MVP v1",
    description: "Lead summaries, next best action, Meta campaign insights with 80/90/100% monthly allowance alerts."
  },
  {
    id: "google_ads",
    name: "Google Ads Analyzer",
    version: "v1.1.0-beta",
    category: "Marketing",
    releaseStage: "v1.1",
    description: "Search, Display & Performance Max reporting, keyword/search term analysis and Quality Score."
  },
  {
    id: "automation",
    name: "Workflow Automation",
    version: "v1.1.0-beta",
    category: "Automation",
    releaseStage: "v1.1",
    description: "Visual trigger-condition-action workflows, SLA escalations, webhooks and idempotent retries."
  },
  {
    id: "agency_portal",
    name: "Agency & Client Portal",
    version: "v1.1.0",
    category: "Agency",
    releaseStage: "v1.1",
    description: "Parent-child client workspaces, workspace switcher, combined reporting and read-only client portal."
  }
];

export const INITIAL_ORGANIZATIONS: Organization[] = [
  {
    id: "org_skyline",
    name: "Skyline Realty",
    industry: "Real Estate",
    type: "standard",
    parentOrganizationId: "org_agency",
    planId: "growth",
    status: "Active",
    billingState: "Paid (Razorpay)",
    ownerName: "Vikram Mehta",
    ownerEmail: "vikram@skylinerealty.in",
    seatsUsed: 8,
    aiUsed: 850,
    slaMinutes: 5,
    metaSyncFreshness: "4 mins ago",
    overrides: { added: [], revoked: [] }
  },
  {
    id: "org_apex",
    name: "Apex EduTech",
    industry: "Education",
    type: "standard",
    parentOrganizationId: "org_agency",
    planId: "trial",
    status: "Active",
    billingState: "Trial • 9 days left",
    ownerName: "Neha Kulkarni",
    ownerEmail: "neha@apexedutech.in",
    seatsUsed: 4,
    aiUsed: 42,
    slaMinutes: 5,
    metaSyncFreshness: "11 mins ago",
    overrides: { added: ["google_ads"], revoked: [] }
  },
  {
    id: "org_nova",
    name: "Nova Dental Clinics",
    industry: "Healthcare Clinics",
    type: "standard",
    parentOrganizationId: "org_agency",
    planId: "starter",
    status: "Active",
    billingState: "Paid (Razorpay)",
    ownerName: "Dr. Ritu Nair",
    ownerEmail: "ritu@novadental.in",
    seatsUsed: 3,
    aiUsed: 230,
    slaMinutes: 10,
    metaSyncFreshness: "18 mins ago",
    overrides: { added: ["lead_assignment"], revoked: [] }
  },
  {
    id: "org_agency",
    name: "GrowthPulse Agency",
    industry: "Performance Marketing Agency",
    type: "agency",
    parentOrganizationId: null,
    planId: "agency",
    status: "Active",
    billingState: "Paid (Razorpay)",
    ownerName: "Rohan Deshmukh",
    ownerEmail: "rohan@growthpulse.in",
    seatsUsed: 11,
    aiUsed: 1840,
    slaMinutes: 5,
    metaSyncFreshness: "4 mins ago",
    overrides: { added: [], revoked: [] }
  }
];

export const TEAM_MEMBERS = [
  { id: "u_aarav", orgId: "org_skyline", name: "Aarav Sharma", role: "Sales Representative", email: "aarav@skylinerealty.in", team: "South Mumbai", status: "Active", leadsCount: 28, avgSlaMin: 2.4 },
  { id: "u_priya", orgId: "org_skyline", name: "Priya Nair", role: "Sales Representative", email: "priya@skylinerealty.in", team: "Thane & Navi Mumbai", status: "Active", leadsCount: 24, avgSlaMin: 3.1 },
  { id: "u_kabir", orgId: "org_skyline", name: "Kabir Verma", role: "Marketing Specialist", email: "kabir@skylinerealty.in", team: "Performance Ads", status: "Active", leadsCount: 0, avgSlaMin: null },
  { id: "u_vikram", orgId: "org_skyline", name: "Vikram Mehta", role: "Client Admin", email: "vikram@skylinerealty.in", team: "Leadership", status: "Active", leadsCount: 6, avgSlaMin: 4.0 },
  { id: "u_ananya", orgId: "org_apex", name: "Ananya Iyer", role: "Admissions Counselor", email: "ananya@apexedutech.in", team: "MBA Admissions", status: "Active", leadsCount: 19, avgSlaMin: 3.8 },
  { id: "u_dev", orgId: "org_nova", name: "Devika Rao", role: "Front Desk Coordinator", email: "devika@novadental.in", team: "Indiranagar", status: "Active", leadsCount: 15, avgSlaMin: 6.2 }
];

export const PIPELINE_STAGES = [
  "New Lead",
  "Contacted",
  "Qualified",
  "Site Visit / Demo",
  "Proposal Sent",
  "Won"
];

export const INITIAL_LEADS: Lead[] = [
  {
    id: "L-1042",
    orgId: "org_skyline",
    name: "Siddharth Malhotra",
    phoneRaw: "98204 51290",
    phoneE164: "+919820451290",
    email: "siddharth.m@gmail.com",
    company: "Individual Buyer",
    city: "Mumbai",
    source: "Meta Lead Ad",
    campaign: "Skyline_3BHK_Worli_LeadGen",
    adSet: "Worli_HNIs_30_45",
    formName: "3BHK Brochure Instant Form",
    stage: "Qualified",
    dealValue: 2850000,
    ownerId: "u_aarav",
    ownerName: "Aarav Sharma",
    slaStatus: "met",
    slaText: "1m 48s response",
    createdAt: "Today, 12:40 PM",
    duplicateFlag: false,
    consent: {
      purpose: "Property consultation & brochure via WhatsApp/Call",
      noticeShown: "DPDP Privacy Notice v2.1",
      capturedAt: "2026-12-10 12:40 IST"
    },
    aiSummary: "High-intent 3BHK buyer in Worli looking for possession within 6 months. Responded positively to brochure; prefers weekend site visit.",
    nextBestAction: "Send 3BHK floor plan + Saturday 11 AM site visit slot on WhatsApp.",
    logs: [
      { type: "meta", by: "Meta Lead Sync", time: "12:40 PM", text: "Lead captured via Instant Form '3BHK Brochure Instant Form' and auto-assigned (Round Robin)." },
      { type: "whatsapp", by: "Aarav Sharma", time: "12:42 PM", text: "Sent WhatsApp template 'Property Brochure + Site Visit' to +919820451290." },
      { type: "call", by: "Aarav Sharma", time: "12:55 PM", text: "One-tap call logged: Connected (4m 12s) — Confirmed budget ₹2.8 Cr." }
    ]
  },
  {
    id: "L-1043",
    orgId: "org_skyline",
    name: "Meera Krishnan",
    phoneRaw: "+91 98192-33410",
    phoneE164: "+919819233410",
    email: "meera.krishnan@outlook.com",
    company: "KPMG India",
    city: "Thane",
    source: "Meta Lead Ad",
    campaign: "Skyline_2BHK_Thane_Retargeting",
    adSet: "Thane_Families_28_40",
    formName: "Price Sheet Unlock Form",
    stage: "New Lead",
    dealValue: 1450000,
    ownerId: "u_aarav",
    ownerName: "Aarav Sharma",
    slaStatus: "warning",
    slaText: "1m 12s left (SLA 5m)",
    createdAt: "Today, 1:11 PM",
    duplicateFlag: false,
    consent: {
      purpose: "Pricing details & callback",
      noticeShown: "DPDP Privacy Notice v2.1",
      capturedAt: "2026-12-10 13:11 IST"
    },
    aiSummary: "Retargeting lead who opened price sheet form twice. High urgency for immediate WhatsApp first touch.",
    nextBestAction: "Trigger WhatsApp click-to-chat now before 5-min SLA expires.",
    logs: [
      { type: "meta", by: "Meta Lead Sync", time: "1:11 PM", text: "Lead synced in 4s from Meta Lead Ad form 'Price Sheet Unlock Form'." }
    ]
  },
  {
    id: "L-1044",
    orgId: "org_skyline",
    name: "Arjun Kapoor",
    phoneRaw: "09920188745",
    phoneE164: "+919920188745",
    email: "arjun.kapoor@techmail.in",
    company: "FinEdge Pvt Ltd",
    city: "Navi Mumbai",
    source: "Meta Lead Ad",
    campaign: "Skyline_3BHK_Worli_LeadGen",
    adSet: "Lookalike_Buyers_2pct",
    formName: "3BHK Brochure Instant Form",
    stage: "Site Visit / Demo",
    dealValue: 2600000,
    ownerId: "u_priya",
    ownerName: "Priya Nair",
    slaStatus: "breached",
    slaText: "Breached (8m 20s)",
    createdAt: "Today, 10:15 AM",
    duplicateFlag: true,
    consent: {
      purpose: "Property consultation & brochure via WhatsApp/Call",
      noticeShown: "DPDP Privacy Notice v2.1",
      capturedAt: "2026-12-10 10:15 IST"
    },
    aiSummary: "Duplicate phone detected (+919920188745 matched earlier November enquiry). Merged history shows strong interest in sea-facing units.",
    nextBestAction: "Confirm Sunday 4 PM sample flat visit via WhatsApp reminder.",
    logs: [
      { type: "meta", by: "Meta Lead Sync", time: "10:15 AM", text: "E.164 phone de-duplication flagged prior contact record." },
      { type: "call", by: "Priya Nair", time: "10:23 AM", text: "One-tap call logged: Connected (2m 45s) — Requested Sunday site visit." }
    ]
  },
  {
    id: "L-1045",
    orgId: "org_skyline",
    name: "Tanvi Deshpande",
    phoneRaw: "+91 97654 11223",
    phoneE164: "+919765411223",
    email: "tanvi.d@yahoo.co.in",
    company: "Self Employed",
    city: "Mumbai",
    source: "Meta Lead Ad",
    campaign: "Skyline_Luxury_Penthouse_Video",
    adSet: "SouthMumbai_Founders",
    formName: "Private Viewing Request",
    stage: "Proposal Sent",
    dealValue: 4200000,
    ownerId: "u_aarav",
    ownerName: "Aarav Sharma",
    slaStatus: "met",
    slaText: "42s response",
    createdAt: "Yesterday, 5:30 PM",
    duplicateFlag: false,
    consent: {
      purpose: "Private viewing & payment plan",
      noticeShown: "DPDP Privacy Notice v2.1",
      capturedAt: "2026-12-09 17:30 IST"
    },
    aiSummary: "Requested payment milestone schedule for 4BHK sky villa. Decision expected by Friday.",
    nextBestAction: "Follow up on sent cost sheet via call at 4:00 PM.",
    logs: [
      { type: "whatsapp", by: "Aarav Sharma", time: "Yesterday, 5:31 PM", text: "Sent WhatsApp cost sheet PDF link." }
    ]
  },
  {
    id: "L-1046",
    orgId: "org_skyline",
    name: "Rakesh Bansal",
    phoneRaw: "98330 77812",
    phoneE164: "+919833077812",
    email: "rakesh.bansal@bansalgroup.in",
    company: "Bansal Logistics",
    city: "Mumbai",
    source: "Meta Lead Ad",
    campaign: "Skyline_2BHK_Thane_Retargeting",
    adSet: "Thane_Investors",
    formName: "Investment Yield Guide",
    stage: "Won",
    dealValue: 1650000,
    ownerId: "u_priya",
    ownerName: "Priya Nair",
    slaStatus: "met",
    slaText: "2m 05s response",
    createdAt: "3 days ago",
    duplicateFlag: false,
    consent: {
      purpose: "Investment guide & sales contact",
      noticeShown: "DPDP Privacy Notice v2.1",
      capturedAt: "2026-12-07 11:20 IST"
    },
    aiSummary: "Closed won booking token ₹5L received. Referred from Thane retargeting campaign.",
    nextBestAction: "Schedule agreement registration handoff.",
    logs: [
      { type: "call", by: "Priya Nair", time: "2 days ago", text: "Connected (6m 10s) — Token payment confirmed." }
    ]
  },
  {
    id: "L-2011",
    orgId: "org_apex",
    name: "Riya Sengupta",
    phoneRaw: "98301 44567",
    phoneE164: "+919830144567",
    email: "riya.sengupta@gmail.com",
    company: "Working Professional",
    city: "Bengaluru",
    source: "Meta Lead Ad",
    campaign: "Apex_ExecutiveMBA_DecBatch",
    adSet: "Tech_Managers_25_34",
    formName: "Scholarship Eligibility Check",
    stage: "Contacted",
    dealValue: 320000,
    ownerId: "u_ananya",
    ownerName: "Ananya Iyer",
    slaStatus: "met",
    slaText: "1m 55s response",
    createdAt: "Today, 11:20 AM",
    duplicateFlag: false,
    consent: {
      purpose: "Program counselling & scholarship info",
      noticeShown: "DPDP Privacy Notice v1.3",
      capturedAt: "2026-12-10 11:20 IST"
    },
    aiSummary: "5 yrs software engineering experience; interested in weekend Executive MBA + 20% merit scholarship.",
    nextBestAction: "Send scholarship interview slot on WhatsApp.",
    logs: [
      { type: "whatsapp", by: "Ananya Iyer", time: "11:22 AM", text: "Sent WhatsApp template 'MBA Brochure & Fee Plan'." }
    ]
  },
  {
    id: "L-3004",
    orgId: "org_nova",
    name: "Karthik Subramanian",
    phoneRaw: "98450 99123",
    phoneE164: "+919845099123",
    email: "karthik.s@gmail.com",
    company: "Patient",
    city: "Bengaluru",
    source: "Meta Lead Ad",
    campaign: "Nova_ClearAligners_Indiranagar",
    adSet: "Bengaluru_22_38",
    formName: "Free 3D Smile Scan Offer",
    stage: "Qualified",
    dealValue: 85000,
    ownerId: "u_dev",
    ownerName: "Devika Rao",
    slaStatus: "met",
    slaText: "3m 10s response",
    createdAt: "Today, 10:05 AM",
    duplicateFlag: false,
    consent: {
      purpose: "Dental consultation booking",
      noticeShown: "DPDP Clinic Notice v1.0",
      capturedAt: "2026-12-10 10:05 IST"
    },
    aiSummary: "Booked 3D Smile Scan for tomorrow 5 PM at Indiranagar clinic.",
    nextBestAction: "Send clinic Google Maps pin via WhatsApp.",
    logs: [
      { type: "call", by: "Devika Rao", time: "10:08 AM", text: "Connected (1m 50s) — Appointment confirmed." }
    ]
  }
];

export const INITIAL_TASKS: TaskItem[] = [
  { id: "T-1", orgId: "org_skyline", leadId: "L-1043", leadName: "Meera Krishnan", title: "First-touch WhatsApp + Call (SLA 5m)", due: "Due in 1 min", priority: "Urgent", owner: "Aarav Sharma", done: false },
  { id: "T-2", orgId: "org_skyline", leadId: "L-1042", leadName: "Siddharth Malhotra", title: "Send Worli 3BHK floor plan & confirm Sat visit", due: "Today, 2:30 PM", priority: "High", owner: "Aarav Sharma", done: false },
  { id: "T-3", orgId: "org_skyline", leadId: "L-1045", leadName: "Tanvi Deshpande", title: "Follow-up call on Penthouse payment plan", due: "Today, 4:00 PM", priority: "High", owner: "Aarav Sharma", done: false },
  { id: "T-4", orgId: "org_skyline", leadId: "L-1044", leadName: "Arjun Kapoor", title: "Confirm Sunday 4 PM sample flat visit", due: "Today, 5:30 PM", priority: "Medium", owner: "Priya Nair", done: true },
  { id: "T-5", orgId: "org_apex", leadId: "L-2011", leadName: "Riya Sengupta", title: "Share Executive MBA scholarship interview link", due: "Today, 3:00 PM", priority: "High", owner: "Ananya Iyer", done: false },
  { id: "T-6", orgId: "org_nova", leadId: "L-3004", leadName: "Karthik Subramanian", title: "Send Indiranagar clinic location on WhatsApp", due: "Today, 2:00 PM", priority: "Medium", owner: "Devika Rao", done: false }
];

export const ASSIGNMENT_RULES = [
  { id: "AR-1", orgId: "org_skyline", name: "Worli 3BHK Campaigns → South Mumbai Round Robin", match: "Campaign contains 'Worli'", strategy: "Round Robin (Aarav, Vikram)", slaMin: 5, active: true },
  { id: "AR-2", orgId: "org_skyline", name: "Thane & Navi Mumbai → Thane Team", match: "City in [Thane, Navi Mumbai]", strategy: "Assign to Priya Nair", slaMin: 5, active: true },
  { id: "AR-3", orgId: "org_skyline", name: "Fallback Default Rule", match: "All other Meta Lead Ads", strategy: "Weighted Round Robin (Active Reps)", slaMin: 10, active: true }
];

export const META_CAMPAIGNS: MetaCampaign[] = [
  {
    id: "MC-1",
    orgId: "org_skyline",
    name: "Skyline_3BHK_Worli_LeadGen",
    status: "Active",
    placement: "Instagram Reels + FB Feed",
    spend: 142000,
    impressions: 482000,
    clicks: 9120,
    leads: 118,
    qualifiedLeads: 46,
    dealsWon: 5,
    crmRevenue: 14250000,
    fatigue: "Healthy",
    aiInsight: "Cost per Qualified Lead (₹3,087) is 28% lower than account average. Video Reel creative #3 drives 64% of site visits."
  },
  {
    id: "MC-2",
    orgId: "org_skyline",
    name: "Skyline_2BHK_Thane_Retargeting",
    status: "Active",
    placement: "Facebook + Instagram Stories",
    spend: 68500,
    impressions: 196000,
    clicks: 3840,
    leads: 64,
    qualifiedLeads: 19,
    dealsWon: 3,
    crmRevenue: 4950000,
    fatigue: "Watch (Freq 3.8)",
    aiInsight: "Frequency reached 3.8 in Thane 28-40 ad set; CPL rose 19% this week. Refresh carousel headline before increasing budget."
  },
  {
    id: "MC-3",
    orgId: "org_skyline",
    name: "Skyline_Luxury_Penthouse_Video",
    status: "Active",
    placement: "Instagram Feed",
    spend: 94000,
    impressions: 165000,
    clicks: 2490,
    leads: 28,
    qualifiedLeads: 15,
    dealsWon: 2,
    crmRevenue: 8400000,
    fatigue: "Healthy",
    aiInsight: "Highest lead-to-qualified rate (53.6%). Sub-2-minute WhatsApp follow-ups converted 2x better than >10-min responses."
  },
  {
    id: "MC-4",
    orgId: "org_apex",
    name: "Apex_ExecutiveMBA_DecBatch",
    status: "Active",
    placement: "FB + IG Feed",
    spend: 54000,
    impressions: 210000,
    clicks: 4300,
    leads: 92,
    qualifiedLeads: 34,
    dealsWon: 9,
    crmRevenue: 2880000,
    fatigue: "Healthy",
    aiInsight: "Scholarship Eligibility form brings 2.1x higher qualified rate than generic brochure form."
  },
  {
    id: "MC-5",
    orgId: "org_nova",
    name: "Nova_ClearAligners_Indiranagar",
    status: "Active",
    placement: "Instagram Reels",
    spend: 29000,
    impressions: 118000,
    clicks: 2650,
    leads: 49,
    qualifiedLeads: 22,
    dealsWon: 7,
    crmRevenue: 595000,
    fatigue: "Healthy",
    aiInsight: "3D Smile Scan offer yields ₹592 CPL with 44.9% clinic appointment show-up."
  }
];

export const GOOGLE_CAMPAIGNS = [
  { id: "GC-1", name: "Search_ExecutiveMBA_India", type: "Search", spend: 41000, clicks: 1840, ctr: "6.4%", conversions: 38, qualityScore: "8/10", crmRevenue: 1600000 },
  { id: "GC-2", name: "PMax_Admissions_SouthIndia", type: "Performance Max", spend: 28500, clicks: 2110, ctr: "3.1%", conversions: 24, qualityScore: "—", crmRevenue: 960000 }
];

export const API_APPROVALS = [
  { provider: "Meta Business Verification & App Review", scope: "ads_read, leads_retrieval, pages_manage_ads", owner: "Platform Lead", status: "Approved (Advanced Access)", notes: "Screencasts verified; webhook live in ap-south-1." },
  { provider: "Google Ads API & OAuth Brand Verification", scope: "Basic Access (Developer Token)", owner: "Platform Lead", status: "In Review (Phase 0)", notes: "Tool design doc submitted; test account active for v1.1 beta." },
  { provider: "WhatsApp Business API (Provider)", scope: "Template & Session Messaging", owner: "Product Owner", status: "Deferred to v1.1", notes: "v1 uses click-to-chat + conversation logging (no approval needed)." }
];

export const INITIAL_DPDP_REQUESTS = [
  { id: "DSR-104", orgName: "Skyline Realty", person: "Suresh Iyer (+919820111222)", type: "Data Export", status: "Completed", sla: "Closed in 4h", createdAt: "2026-12-08" },
  { id: "DSR-105", orgName: "Skyline Realty", person: "Pooja Shah (+919811223344)", type: "Data Deletion", status: "Pending Verification", sla: "2 days remaining", createdAt: "2026-12-10" },
  { id: "DSR-106", orgName: "Apex EduTech", person: "Manish Verma (+919900112233)", type: "Correction", status: "Completed", sla: "Closed in 1h", createdAt: "2026-12-09" }
];

export const INITIAL_AI_LEDGER = [
  { time: "12:58 PM", org: "Skyline Realty", user: "Aarav Sharma", feature: "Lead Summary", model: "gemini-flash-lite", tokens: 640, costInr: "₹0.04", units: 2, status: "Success" },
  { time: "12:44 PM", org: "Skyline Realty", user: "Kabir Verma", feature: "Meta Campaign Insight", model: "gemini-pro", tokens: 2480, costInr: "₹0.38", units: 5, status: "Success" },
  { time: "11:25 AM", org: "Apex EduTech", user: "Ananya Iyer", feature: "Next Best Action", model: "gemini-flash", tokens: 920, costInr: "₹0.09", units: 3, status: "Success" },
  { time: "10:19 AM", org: "Skyline Realty", user: "Priya Nair", feature: "Lead Analysis", model: "gemini-flash", tokens: 1120, costInr: "₹0.11", units: 3, status: "Success" }
];

export const INITIAL_AUDIT_LOGS = [
  { time: "Today, 12:15 PM", actor: "Super Admin (Platform Ops)", org: "Apex EduTech", action: "Module Override Added", detail: "Granted 'google_ads' override (Reason: Design partner v1.1 beta test)" },
  { time: "Today, 11:02 AM", actor: "Super Admin (Platform Ops)", org: "Nova Dental Clinics", action: "Module Override Added", detail: "Granted 'lead_assignment' override (Reason: Multi-receptionist trial)" },
  { time: "Yesterday, 6:40 PM", actor: "Vikram Mehta (Client Admin)", org: "Skyline Realty", action: "Assignment Rule Updated", detail: "Set Worli 3BHK SLA threshold to 5 minutes" },
  { time: "Yesterday, 4:10 PM", actor: "Rohan Deshmukh (Agency Admin)", org: "GrowthPulse Agency", action: "Client Portal Link Issued", detail: "Read-only portal access granted to Skyline Owner" }
];

export const WHATSAPP_TEMPLATES = [
  {
    id: "tpl_brochure",
    name: "Instant Brochure + Site Visit",
    body: "Hi {{name}}, thank you for your interest in {{campaign}}. Here is the brochure & floor plan. Would you like a quick call or site visit this weekend?"
  },
  {
    id: "tpl_callback",
    name: "Quick 2-Min Follow-up",
    body: "Hi {{name}}, {{owner}} from {{org}} here! Tried reaching you regarding your enquiry. Reply here with a convenient time to connect."
  },
  {
    id: "tpl_reminder",
    name: "Appointment / Demo Reminder",
    body: "Hi {{name}}, looking forward to speaking with you today! Let us know if you need the location pin or any details beforehand."
  }
];
