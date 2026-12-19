/**
 * Centralized URL & route configuration.
 * Defaults to local relative routes (e.g. http://localhost:5173/) for development.
 * Production marketing/CRM domains can be supplied later via VITE_MARKETING_URL
 * and VITE_CRM_APP_URL without modifying components.
 */
export const MARKETING_SITE_URL = import.meta.env.VITE_MARKETING_URL || '';

export const CRM_APP_URL = import.meta.env.VITE_CRM_APP_URL || '';

export const LOCAL_ROUTES = {
  home: '/',
  login: '/login',
  organizationLogin: '/organization/login',
  organizationPortal: '/organization',
  employeeLogin: '/employee/login',
  employeePortal: '/employee',
  startFreeTrial: '/start-free-trial',
} as const;

export const CRM_ROUTES = {
  home: `${MARKETING_SITE_URL}/`,
  login: `${CRM_APP_URL}${LOCAL_ROUTES.login}`,
  organizationLogin: `${CRM_APP_URL}${LOCAL_ROUTES.organizationLogin}`,
  organizationPortal: `${CRM_APP_URL}${LOCAL_ROUTES.organizationPortal}`,
  employeeLogin: `${CRM_APP_URL}${LOCAL_ROUTES.employeeLogin}`,
  employeePortal: `${CRM_APP_URL}${LOCAL_ROUTES.employeePortal}`,
  startFreeTrial: `${CRM_APP_URL}${LOCAL_ROUTES.startFreeTrial}`,
} as const;
