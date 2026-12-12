import { Outlet } from 'react-router-dom';
import { SUPER_ADMIN_NAVIGATION } from '@/config/navigation';
import { PortalLayout } from '@/layouts/PortalLayout';

export function SuperAdminLayout() {
  return (
    <PortalLayout config={SUPER_ADMIN_NAVIGATION}>
      <Outlet />
    </PortalLayout>
  );
}
