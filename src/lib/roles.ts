import type { PortalType } from '@/lib/auth-context';

export function derivePortalTypeFromRole(roleKey: string): PortalType {
  return roleKey === 'owner' || roleKey === 'admin' ? 'admin' : 'employee';
}

