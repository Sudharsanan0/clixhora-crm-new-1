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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E9E5EF] bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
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
                      ? 'text-[#6B3FD6] dark:text-purple-300'
                      : 'text-[#777486] hover:text-[#252238] dark:text-slate-200 dark:hover:text-white',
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
                      ? 'bg-[#F5F1FA] text-[#6B3FD6] dark:bg-[#6B3FD6]/25 dark:text-purple-200'
                      : 'text-[#777486] hover:text-[#252238] dark:text-slate-200 dark:hover:text-white',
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
