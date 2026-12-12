import { NavLink } from 'react-router-dom';
import { NavIcon } from '@/components/NavIcon';
import type { BottomBarItem } from '@/config/navigation';
import { cn } from '@/lib/utils';

export interface MobileBottomBarProps {
  items: BottomBarItem[];
  isDrawerOpen: boolean;
  onOpenDrawer: () => void;
}

export function MobileBottomBar({
  items,
  isDrawerOpen,
  onOpenDrawer,
}: MobileBottomBarProps) {
  return (
    <nav
      aria-label="Employee mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xs md:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          if (item.action === 'open-drawer' || !item.path) {
            return (
              <li key={item.label} className="flex">
                <button
                  type="button"
                  onClick={onOpenDrawer}
                  aria-expanded={isDrawerOpen}
                  className={cn(
                    'flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors cursor-pointer',
                    isDrawerOpen
                      ? 'text-blue-700'
                      : 'text-slate-600 hover:text-slate-950',
                  )}
                >
                  <NavIcon name={item.icon} className="h-5 w-5" />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          }

          return (
            <li key={item.path} className="flex">
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:text-slate-950',
                  )
                }
              >
                <NavIcon name={item.icon} className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
