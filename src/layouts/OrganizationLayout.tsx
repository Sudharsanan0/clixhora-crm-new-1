import { Outlet } from 'react-router-dom';
import { ORGANIZATION_NAVIGATION } from '@/config/navigation';
import { PortalLayout } from '@/layouts/PortalLayout';

export function OrganizationLayout() {
  return (
    <PortalLayout config={ORGANIZATION_NAVIGATION}>
      <Outlet />
    </PortalLayout>
  );
}
