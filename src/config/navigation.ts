export type PortalId = 'super-admin' | 'organization' | 'employee';

export interface NavItem {
  label: string;
  path: string;
  /** Icon key resolved by the layout component so this file remains pure data. */
  icon: string;
}

export interface NavGroup {
  heading: string;
  items: NavItem[];
}

export interface BottomBarItem {
  label: string;
  /** Omit path for action items like "More" that open the navigation drawer. */
  path?: string;
  action?: 'open-drawer';
  icon: string;
}

export interface PortalNavigationConfig {
  id: PortalId;
  portalTitle: string;
  basePath: string;
  loginPath: string;
  groups: NavGroup[];
  bottomBar?: BottomBarItem[];
}

/**
 * Fixed Stage 1 navigation definitions from docs/PROJECT_CONTEXT.md (Section 3).
 * In Stage 4+, these menus will be resolved dynamically from Supabase plan defaults,
 * organization overrides, and user permissions.
 */
export const SUPER_ADMIN_NAVIGATION: PortalNavigationConfig = {
  id: 'super-admin',
  portalTitle: 'Super Admin',
  basePath: '/super-admin',
  loginPath: '/super-admin/login',
  groups: [
    {
      heading: 'Platform Overview',
      items: [
        { label: 'Dashboard', path: '/super-admin', icon: 'layout-dashboard' },
        { label: 'Platform Analytics', path: '/super-admin/analytics', icon: 'bar-chart-3' },
        { label: 'Revenue & MRR', path: '/super-admin/revenue', icon: 'indian-rupee' },
        { label: 'Organization Growth', path: '/super-admin/growth', icon: 'trending-up' },
        { label: 'Platform Usage', path: '/super-admin/usage', icon: 'activity' },
      ],
    },
    {
      heading: 'SaaS Management',
      items: [
        { label: 'Organizations / Clients', path: '/super-admin/organizations', icon: 'building-2' },
        { label: 'Agencies & Linked Clients', path: '/super-admin/agencies', icon: 'network' },
        { label: 'All Users', path: '/super-admin/users', icon: 'users' },
        { label: 'Subscription Plans', path: '/super-admin/plans', icon: 'layers' },
        { label: 'Add-ons & Pricing', path: '/super-admin/addons', icon: 'package-plus' },
        { label: 'Payments & Invoices', path: '/super-admin/payments', icon: 'credit-card' },
        { label: 'Trials & Renewals', path: '/super-admin/trials', icon: 'calendar-clock' },
      ],
    },
    {
      heading: 'Module Control Center',
      items: [
        { label: 'Module Library', path: '/super-admin/modules', icon: 'blocks' },
        { label: 'Create / Configure Module', path: '/super-admin/modules/configure', icon: 'sliders-horizontal' },
        { label: 'Plan Default Modules', path: '/super-admin/modules/plan-defaults', icon: 'list-checks' },
        { label: 'Module Permissions', path: '/super-admin/modules/permissions', icon: 'shield-check' },
        { label: 'Organization Module Access', path: '/super-admin/modules/org-access', icon: 'key-round' },
        { label: 'Feature Entitlements', path: '/super-admin/modules/entitlements', icon: 'badge-check' },
        { label: 'Module Versions & Releases', path: '/super-admin/modules/releases', icon: 'git-branch' },
        { label: 'Feature Flags', path: '/super-admin/modules/feature-flags', icon: 'flag' },
      ],
    },
    {
      heading: 'AI Management',
      items: [
        { label: 'AI Providers & Models', path: '/super-admin/ai/providers', icon: 'cpu' },
        { label: 'Plan AI Allowances', path: '/super-admin/ai/allowances', icon: 'gauge' },
        { label: 'Organization Allowance Overrides', path: '/super-admin/ai/overrides', icon: 'sliders' },
        { label: 'AI Usage & Cost Analytics', path: '/super-admin/ai/analytics', icon: 'pie-chart' },
        { label: 'AI Limits & Policies', path: '/super-admin/ai/policies', icon: 'shield-alert' },
        { label: 'AI Logs', path: '/super-admin/ai/logs', icon: 'scroll-text' },
      ],
    },
    {
      heading: 'Integrations',
      items: [
        { label: 'Third-Party Integration Marketplace', path: '/super-admin/integrations/marketplace', icon: 'store' },
        { label: 'Meta Platform Integration', path: '/super-admin/integrations/meta', icon: 'megaphone' },
        { label: 'Google Ads Integration', path: '/super-admin/integrations/google-ads', icon: 'globe' },
        { label: 'WhatsApp Integration', path: '/super-admin/integrations/whatsapp', icon: 'message-circle' },
        { label: 'Email & SMS Providers', path: '/super-admin/integrations/email-sms', icon: 'mail' },
        { label: 'API Approval Status', path: '/super-admin/integrations/api-approval', icon: 'file-check' },
        { label: 'API Management', path: '/super-admin/integrations/api-management', icon: 'code-2' },
        { label: 'Webhooks', path: '/super-admin/integrations/webhooks', icon: 'webhook' },
        { label: 'Integration Logs', path: '/super-admin/integrations/logs', icon: 'file-text' },
      ],
    },
    {
      heading: 'System Administration',
      items: [
        { label: 'Roles & Permissions', path: '/super-admin/system/roles', icon: 'lock' },
        { label: 'Audit Logs', path: '/super-admin/system/audit-logs', icon: 'history' },
        { label: 'System Health', path: '/super-admin/system/health', icon: 'heart-pulse' },
        { label: 'Background Jobs', path: '/super-admin/system/jobs', icon: 'workflow' },
        { label: 'Backups & Data Management', path: '/super-admin/system/backups', icon: 'database-backup' },
        { label: 'Data Requests', path: '/super-admin/system/data-requests', icon: 'file-lock-2' },
        { label: 'Support & Tickets', path: '/super-admin/system/support', icon: 'life-buoy' },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Platform Settings', path: '/super-admin/settings', icon: 'settings' },
        { label: 'My Profile', path: '/super-admin/profile', icon: 'user-circle' },
        { label: 'Logout', path: '/super-admin/logout', icon: 'log-out' },
      ],
    },
  ],
};

/**
 * Note: "Agency Management (Agency plan only)" is intentionally hidden until Stage 5+.
 */
export const ORGANIZATION_NAVIGATION: PortalNavigationConfig = {
  id: 'organization',
  portalTitle: 'Organization Admin',
  basePath: '/organization',
  loginPath: '/organization/login',
  groups: [
    {
      heading: 'Workspace',
      items: [
        { label: 'Dashboard', path: '/organization', icon: 'layout-dashboard' },
        { label: 'Leads', path: '/organization/leads', icon: 'user-plus' },
        { label: 'Contacts', path: '/organization/contacts', icon: 'contact' },
        { label: 'Clients', path: '/organization/clients', icon: 'briefcase' },
        { label: 'Companies', path: '/organization/companies', icon: 'building-2' },
        { label: 'Deals & Pipelines', path: '/organization/deals', icon: 'kanban' },
        { label: 'Appointments', path: '/organization/appointments', icon: 'calendar-check' },
        { label: 'Tasks & Activities', path: '/organization/tasks', icon: 'check-square' },
        { label: 'Notes', path: '/organization/notes', icon: 'sticky-note' },
        { label: 'Duplicate Leads', path: '/organization/duplicates', icon: 'copy-check' },
        { label: 'Lead Assignment Rules', path: '/organization/assignment-rules', icon: 'git-fork' },
        { label: 'Speed-to-Lead SLA', path: '/organization/sla', icon: 'timer' },
      ],
    },
    {
      heading: 'Marketing',
      items: [
        { label: 'Meta Ads', path: '/organization/marketing/meta-ads', icon: 'megaphone' },
        { label: 'Google Ads', path: '/organization/marketing/google-ads', icon: 'globe' },
        { label: 'Performance', path: '/organization/marketing/performance', icon: 'trending-up' },
        { label: 'Campaign Attribution', path: '/organization/marketing/attribution', icon: 'target' },
        { label: 'Marketing Reports', path: '/organization/marketing/reports', icon: 'bar-chart-3' },
        { label: 'Unified Marketing Overview', path: '/organization/marketing/overview', icon: 'pie-chart' },
      ],
    },
    {
      heading: 'Communication',
      items: [
        { label: 'Messages', path: '/organization/communication/messages', icon: 'message-square' },
        { label: 'WhatsApp', path: '/organization/communication/whatsapp', icon: 'message-circle' },
        { label: 'Call Logs', path: '/organization/communication/calls', icon: 'phone' },
        { label: 'Email', path: '/organization/communication/email', icon: 'mail' },
        { label: 'Notifications', path: '/organization/communication/notifications', icon: 'bell' },
      ],
    },
    {
      heading: 'AI & Automation',
      items: [
        { label: 'AI Assistant', path: '/organization/ai/assistant', icon: 'sparkles' },
        { label: 'AI Insights', path: '/organization/ai/insights', icon: 'lightbulb' },
        { label: 'Workflow Automation', path: '/organization/ai/automation', icon: 'workflow' },
        { label: 'Automation History', path: '/organization/ai/history', icon: 'history' },
      ],
    },
    {
      heading: 'Business Management',
      items: [
        { label: 'Products & Services', path: '/organization/business/products', icon: 'package' },
        { label: 'Quotations', path: '/organization/business/quotations', icon: 'file-spreadsheet' },
        { label: 'Documents', path: '/organization/business/documents', icon: 'folder-open' },
        { label: 'Invoices & Payments (future)', path: '/organization/business/invoices', icon: 'receipt' },
      ],
    },
    {
      heading: 'Analytics',
      items: [
        { label: 'Sales Analytics', path: '/organization/analytics/sales', icon: 'line-chart' },
        { label: 'Lead Analytics', path: '/organization/analytics/leads', icon: 'bar-chart-2' },
        { label: 'Employee Performance', path: '/organization/analytics/employees', icon: 'award' },
        { label: 'Customer Analytics', path: '/organization/analytics/customers', icon: 'users' },
        { label: 'Custom Reports', path: '/organization/analytics/custom-reports', icon: 'file-bar-chart' },
      ],
    },
    {
      heading: 'Organization Management',
      items: [
        { label: 'Employees', path: '/organization/settings/employees', icon: 'users' },
        { label: 'Teams & Departments', path: '/organization/settings/teams', icon: 'users-round' },
        { label: 'Roles & Permissions', path: '/organization/settings/roles', icon: 'lock' },
        { label: 'Integrations', path: '/organization/settings/integrations', icon: 'plug' },
        { label: 'Custom Fields', path: '/organization/settings/custom-fields', icon: 'list-plus' },
        { label: 'Saved Views', path: '/organization/settings/saved-views', icon: 'bookmark' },
        { label: 'Workspace Settings', path: '/organization/settings/workspace', icon: 'settings' },
        { label: 'Data Privacy', path: '/organization/settings/privacy', icon: 'shield-check' },
      ],
    },
    {
      heading: 'Account & Billing',
      items: [
        { label: 'Subscription Details', path: '/organization/account/subscription', icon: 'credit-card' },
        { label: 'Add-ons', path: '/organization/account/addons', icon: 'package-plus' },
        { label: 'AI Usage', path: '/organization/account/ai-usage', icon: 'gauge' },
        { label: 'Payment History', path: '/organization/account/payments', icon: 'receipt' },
        { label: 'Help & Support', path: '/organization/account/support', icon: 'life-buoy' },
        { label: 'My Profile', path: '/organization/account/profile', icon: 'user-circle' },
        { label: 'Logout', path: '/organization/logout', icon: 'log-out' },
      ],
    },
  ],
};

export const EMPLOYEE_NAVIGATION: PortalNavigationConfig = {
  id: 'employee',
  portalTitle: 'Employee Portal',
  basePath: '/employee',
  loginPath: '/employee/login',
  groups: [
    {
      heading: 'My Workspace',
      items: [
        { label: 'Dashboard', path: '/employee', icon: 'layout-dashboard' },
        { label: 'My Leads', path: '/employee/leads', icon: 'user-plus' },
        { label: 'My Clients', path: '/employee/clients', icon: 'briefcase' },
        { label: 'My Appointments', path: '/employee/appointments', icon: 'calendar-check' },
        { label: 'Follow-ups Due Today', path: '/employee/follow-ups', icon: 'clock' },
        { label: 'My Tasks', path: '/employee/tasks', icon: 'check-square' },
        { label: 'Calendar', path: '/employee/calendar', icon: 'calendar' },
      ],
    },
    {
      heading: 'Communication',
      items: [
        { label: 'Messages', path: '/employee/messages', icon: 'message-square' },
        { label: 'WhatsApp', path: '/employee/whatsapp', icon: 'message-circle' },
        { label: 'Call History', path: '/employee/calls', icon: 'phone' },
        { label: 'Email', path: '/employee/email', icon: 'mail' },
      ],
    },
    {
      heading: 'Marketing (if permitted)',
      items: [
        { label: 'Meta Ads Reports', path: '/employee/marketing/meta-ads', icon: 'megaphone' },
        { label: 'Google Ads Reports', path: '/employee/marketing/google-ads', icon: 'globe' },
        { label: 'Performance Reports', path: '/employee/marketing/performance', icon: 'trending-up' },
      ],
    },
    {
      heading: 'Productivity',
      items: [
        { label: 'Notes', path: '/employee/notes', icon: 'sticky-note' },
        { label: 'AI Assistant', path: '/employee/ai-assistant', icon: 'sparkles' },
        { label: 'Notifications', path: '/employee/notifications', icon: 'bell' },
        { label: 'My Documents', path: '/employee/documents', icon: 'folder-open' },
      ],
    },
    {
      heading: 'Personal',
      items: [
        { label: 'My Profile', path: '/employee/profile', icon: 'user-circle' },
        { label: 'Personal Settings', path: '/employee/settings', icon: 'settings' },
        { label: 'Help & Support', path: '/employee/support', icon: 'life-buoy' },
        { label: 'Logout', path: '/employee/logout', icon: 'log-out' },
      ],
    },
  ],
  bottomBar: [
    { label: 'Today', path: '/employee/follow-ups', icon: 'clock' },
    { label: 'Leads', path: '/employee/leads', icon: 'user-plus' },
    { label: 'Calendar', path: '/employee/calendar', icon: 'calendar' },
    { label: 'Messages', path: '/employee/messages', icon: 'message-square' },
    { label: 'More', action: 'open-drawer', icon: 'menu' },
  ],
};

export const PORTAL_NAVIGATIONS: Record<PortalId, PortalNavigationConfig> = {
  'super-admin': SUPER_ADMIN_NAVIGATION,
  organization: ORGANIZATION_NAVIGATION,
  employee: EMPLOYEE_NAVIGATION,
};
