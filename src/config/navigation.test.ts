import { describe, expect, it } from 'vitest';
import {
  EMPLOYEE_NAVIGATION,
  ORGANIZATION_NAVIGATION,
  SUPER_ADMIN_NAVIGATION,
} from '@/config/navigation';

describe('Stage 1 navigation config', () => {
  it('defines all 7 Super Admin groups and items in exact order', () => {
    expect(SUPER_ADMIN_NAVIGATION.groups.map((g) => g.heading)).toEqual([
      'Platform Overview',
      'SaaS Management',
      'Module Control Center',
      'AI Management',
      'Integrations',
      'System Administration',
      'Account',
    ]);

    const allLabels = SUPER_ADMIN_NAVIGATION.groups.flatMap((g) =>
      g.items.map((item) => item.label),
    );
    expect(allLabels).toHaveLength(45);
    expect(allLabels).toContain('Third-Party Integration Marketplace');
    expect(allLabels).toContain('Organization Allowance Overrides');
    expect(allLabels).toContain('Logout');
  });

  it('defines 8 Organization Admin groups and hides Agency Management until Stage 5+', () => {
    const headings = ORGANIZATION_NAVIGATION.groups.map((g) => g.heading);
    expect(headings).toEqual([
      'Workspace',
      'Marketing',
      'Communication',
      'AI & Automation',
      'Business Management',
      'Analytics',
      'Organization Management',
      'Account & Billing',
    ]);
    expect(headings).not.toContain('Agency Management');

    const allLabels = ORGANIZATION_NAVIGATION.groups.flatMap((g) =>
      g.items.map((item) => item.label),
    );
    expect(allLabels).toHaveLength(51);
    expect(allLabels).not.toContain('Client Organizations');
    expect(allLabels).not.toContain('Switch Workspace');
  });

  it('defines Employee sidebar groups and the 5-item phone bottom bar', () => {
    expect(EMPLOYEE_NAVIGATION.groups.map((g) => g.heading)).toEqual([
      'My Workspace',
      'Communication',
      'Marketing (if permitted)',
      'Productivity',
      'Personal',
    ]);

    expect(EMPLOYEE_NAVIGATION.bottomBar?.map((b) => b.label)).toEqual([
      'Today',
      'Leads',
      'Calendar',
      'Messages',
      'More',
    ]);
  });

  it('uses unique paths within each portal', () => {
    for (const nav of [
      SUPER_ADMIN_NAVIGATION,
      ORGANIZATION_NAVIGATION,
      EMPLOYEE_NAVIGATION,
    ]) {
      const paths = nav.groups.flatMap((g) => g.items.map((i) => i.path));
      expect(new Set(paths).size).toBe(paths.length);
    }
  });
});
