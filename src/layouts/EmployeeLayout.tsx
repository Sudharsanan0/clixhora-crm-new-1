import { Outlet } from 'react-router-dom';
import { EMPLOYEE_NAVIGATION } from '@/config/navigation';
import { PortalLayout } from '@/layouts/PortalLayout';

export function EmployeeLayout() {
  return (
    <PortalLayout config={EMPLOYEE_NAVIGATION} showBottomBar>
      <Outlet />
    </PortalLayout>
  );
}
