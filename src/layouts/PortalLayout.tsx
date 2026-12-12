import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { MobileBottomBar } from '@/components/MobileBottomBar';
import { NavIcon } from '@/components/NavIcon';
import type { NavItem, PortalNavigationConfig } from '@/config/navigation';
import { cn } from '@/lib/utils';

export interface PortalLayoutProps {
  config: PortalNavigationConfig;
  showBottomBar?: boolean;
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
}

function SidebarNavList({ config, onNavigate }: SidebarNavListProps) {
  return (
    <nav aria-label={`${config.portalTitle} navigation`} className="flex-1 overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        {config.groups.map((group) => (
          <div key={group.heading} className="space-y-1.5">
            <h2 className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {group.heading}
            </h2>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    end={item.path === config.basePath}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400',
                        isActive
                          ? 'bg-blue-600 font-semibold text-white shadow-xs'
                          : 'text-slate-300 hover:bg-slate-900 hover:text-white',
                      )
                    }
                  >
                    <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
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
  children,
}: PortalLayoutProps) {
  const [drawerOpenForPath, setDrawerOpenForPath] = useState<string | null>(null);
  const drawerId = useId();
  const location = useLocation();
  const drawerOpen = drawerOpenForPath === location.pathname;
  const activeRoute = findActiveRoute(config, location.pathname);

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
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop persistent dark navy sidebar */}
      <aside
        aria-label={`${config.portalTitle} sidebar`}
        className="hidden w-72 shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 md:flex"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              C
            </span>
            <span className="flex flex-col leading-tight">
              <span>Clixhora CRM</span>
              <span className="text-[11px] font-medium text-slate-400">
                {config.portalTitle}
              </span>
            </span>
          </Link>
        </div>
        <SidebarNavList config={config} />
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
            className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col bg-slate-950 text-slate-100 shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-xs font-bold text-white">
                  C
                </span>
                <span className="text-sm font-semibold text-white">{config.portalTitle}</span>
              </div>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setDrawerOpenForPath(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarNavList config={config} onNavigate={() => setDrawerOpenForPath(null)} />
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerId}
              onClick={() => setDrawerOpenForPath(location.pathname)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 md:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500">
                {config.portalTitle} · {activeRoute.groupHeading}
              </p>
              <p className="truncate text-sm font-semibold text-slate-950">
                {activeRoute.item.label}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 sm:inline-flex">
              Stage 1 Static Menu
            </span>
            <Link
              to={config.loginPath}
              className="inline-flex h-9 items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-900 hover:bg-slate-100"
            >
              Login page
            </Link>
          </div>
        </header>

        <main
          className={cn(
            'flex-1 px-4 py-6 sm:px-6',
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
