import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { MobileBottomBar } from '@/components/MobileBottomBar';
import { NavIcon } from '@/components/NavIcon';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { NavItem, PortalNavigationConfig } from '@/config/navigation';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

export interface PortalLayoutProps {
  config: PortalNavigationConfig;
  showBottomBar?: boolean;
  logoutRedirectPath?: string;
  children?: ReactNode;
}

interface ActiveRouteInfo {
  groupHeading: string;
  item: NavItem;
}

function findActiveRoute(
  config: PortalNavigationConfig,
  pathname: string,
): ActiveRouteInfo {
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith('/')
      ? pathname.slice(0, -1)
      : pathname;

  for (const group of config.groups) {
    for (const item of group.items) {
      if (item.path === normalizedPath) {
        return { groupHeading: group.heading, item };
      }
    }
  }

  const fallbackGroup = config.groups[0];
  return {
    groupHeading: fallbackGroup.heading,
    item: fallbackGroup.items[0],
  };
}

interface SidebarNavListProps {
  config: PortalNavigationConfig;
  onNavigate?: () => void;
  onLogout: () => void;
}

function SidebarNavList({ config, onNavigate, onLogout }: SidebarNavListProps) {
  return (
    <nav
      aria-label={`${config.portalTitle} navigation`}
      className="no-scrollbar flex-1 overflow-y-auto px-3 py-4"
    >
      <div className="space-y-6">
        {config.groups.map((group) => (
          <div key={group.heading} className="space-y-1.5">
            <h2 className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#777486] dark:text-slate-300">
              {group.heading}
            </h2>
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.path}>
                  {item.label === 'Logout' ? (
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate?.();
                        onLogout();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#252238] transition-colors hover:bg-[#F5F1FA] hover:text-[#6B3FD6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6] dark:text-slate-100 dark:hover:bg-[#6B3FD6]/25 dark:hover:text-white cursor-pointer"
                    >
                      <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  ) : (
                    <NavLink
                      to={item.path}
                      end={item.path === config.basePath}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]',
                          isActive
                            ? 'bg-[#6B3FD6] font-semibold text-white shadow-xs'
                            : 'font-medium text-[#252238] hover:bg-[#F5F1FA] hover:text-[#6B3FD6] dark:text-slate-100 dark:hover:bg-[#6B3FD6]/25 dark:hover:text-white',
                        )
                      }
                    >
                      <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}

export function PortalLayout({
  config,
  showBottomBar = false,
  logoutRedirectPath = '/login',
  children,
}: PortalLayoutProps) {
  const [drawerOpenForPath, setDrawerOpenForPath] = useState<string | null>(null);
  const drawerId = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const drawerOpen = drawerOpenForPath === location.pathname;
  const activeRoute = findActiveRoute(config, location.pathname);

  async function handleLogout() {
    await signOut();
    navigate(logoutRedirectPath, { replace: true });
  }

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDrawerOpenForPath(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  return (
    <div className="flex min-h-screen bg-[#FAF9FC] text-[#252238] dark:bg-slate-950 dark:text-slate-100 md:h-screen md:overflow-hidden">
      {/* Desktop persistent sidebar */}
      <aside
        aria-label={`${config.portalTitle} sidebar`}
        className="hidden w-72 shrink-0 flex-col border-r border-[#E9E5EF] bg-white text-[#252238] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 md:flex md:h-full"
      >
        <div className="flex shrink-0 flex-col gap-2 border-b border-[#E9E5EF] px-4 py-5 dark:border-slate-800">
          <Link
            to="/"
            className="flex items-center rounded-md py-0.5 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
          >
            <BrandLogo className="h-14 w-auto max-w-full object-contain" />
          </Link>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[#E5B85C]/45 bg-[#F5F1FA] px-2.5 py-0.5 text-xs font-semibold text-[#6B3FD6] dark:border-[#E5B85C]/30 dark:bg-[#6B3FD6]/25 dark:text-purple-200">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E5B85C]" aria-hidden="true" />
            {config.portalTitle}
          </span>
        </div>
        <SidebarNavList config={config} onLogout={() => void handleLogout()} />
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            aria-hidden="true"
            onClick={() => setDrawerOpenForPath(null)}
          />
          <aside
            id={drawerId}
            aria-label={`${config.portalTitle} mobile drawer`}
            className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white text-slate-900 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E9E5EF] px-4 py-3.5 dark:border-slate-800">
              <div className="flex min-w-0 flex-col gap-1.5">
                <BrandLogo className="h-12 w-auto max-w-full object-contain" />
                <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[#E5B85C]/45 bg-[#F5F1FA] px-2.5 py-0.5 text-xs font-semibold text-[#6B3FD6] dark:border-[#E5B85C]/30 dark:bg-[#6B3FD6]/25 dark:text-purple-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#E5B85C]" aria-hidden="true" />
                  {config.portalTitle}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpenForPath(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#777486] hover:bg-[#F5F1FA] hover:text-[#252238] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarNavList
              config={config}
              onNavigate={() => setDrawerOpenForPath(null)}
              onLogout={() => void handleLogout()}
            />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col md:h-full md:overflow-hidden">
        <header className="sticky top-0 z-20 flex h-20 shrink-0 items-center justify-between gap-3 border-b border-[#E9E5EF] bg-white px-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() => setDrawerOpenForPath(location.pathname)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E9E5EF] bg-white text-[#252238] hover:bg-[#F5F1FA] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 md:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#777486] dark:text-slate-300">
                {config.portalTitle} · {activeRoute.groupHeading}
              </p>
              <p className="truncate text-sm font-semibold text-[#252238] dark:text-white">
                {activeRoute.item.label}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full border border-[#E9E5EF] bg-[#F5F1FA] px-2.5 py-1 text-xs font-medium text-[#252238] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 sm:inline-flex">
              Stage 1 Static Menu
            </span>
            <ThemeToggle />
            <Link
              to={config.loginPath}
              className="inline-flex h-9 items-center justify-center rounded-md border border-[#E9E5EF] bg-white px-3 text-xs font-medium text-[#252238] hover:bg-[#F5F1FA] hover:text-[#6B3FD6] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Login page
            </Link>
          </div>
        </header>

        <main
          className={cn(
            'flex-1 px-4 py-6 sm:px-6 md:overflow-y-auto',
            showBottomBar && config.bottomBar ? 'pb-24 md:pb-8' : 'pb-8',
          )}
        >
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>

      {showBottomBar && config.bottomBar ? (
        <MobileBottomBar
          items={config.bottomBar}
          isDrawerOpen={drawerOpen}
          onOpenDrawer={() => setDrawerOpenForPath(location.pathname)}
        />
      ) : null}
    </div>
  );
}
