import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { SUPER_ADMIN_NAVIGATION } from '@/config/navigation';
import { PortalLayout } from '@/layouts/PortalLayout';
import { useAuth } from '@/lib/auth-context';
import { SUPER_ADMIN_IDLE_LOGOUT_MESSAGE } from '@/pages/SuperAdminLoginPage';

export const SUPER_ADMIN_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

const ACTIVITY_EVENTS: readonly (keyof WindowEventMap)[] = [
  'mousemove',
  'mousedown',
  'keydown',
  'scroll',
  'touchstart',
  'click',
  'pointerdown',
];

export function SuperAdminLayout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    function clearTimer() {
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
    }

    function scheduleTimeout() {
      clearTimer();
      timeoutId = setTimeout(() => {
        void (async () => {
          try {
            await signOut();
          } finally {
            if (active) {
              navigate('/super-admin/login', {
                replace: true,
                state: { notice: SUPER_ADMIN_IDLE_LOGOUT_MESSAGE },
              });
            }
          }
        })();
      }, SUPER_ADMIN_IDLE_TIMEOUT_MS);
    }

    function handleActivity() {
      scheduleTimeout();
    }

    scheduleTimeout();
    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, handleActivity, { passive: true });
    }

    return () => {
      active = false;
      clearTimer();
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, handleActivity);
      }
    };
  }, [navigate, signOut]);

  return (
    <PortalLayout config={SUPER_ADMIN_NAVIGATION} logoutRedirectPath="/super-admin/login">
      <Outlet />
    </PortalLayout>
  );
}
