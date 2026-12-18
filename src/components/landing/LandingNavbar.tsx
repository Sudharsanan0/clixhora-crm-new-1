import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { MARKETING_SITE_URL } from '@/config/domains';

const PRODUCT_LINKS = [
  { label: 'Workspace Overview', href: '#overview', description: 'Unified CRM in one place' },
  { label: 'Core CRM Capabilities', href: '#capabilities', description: 'Leads, deals, tasks & reports' },
  { label: 'Marketing & Communication', href: '#marketing-comms', description: 'Ads, WhatsApp, email & calls' },
  { label: 'AI & Automation', href: '#ai-automation', description: 'Planned workflow intelligence' },
  { label: 'Connected Portals', href: '#portals', description: 'Organization Admin & Employee Portal' },
];

export interface LandingNavbarProps {
  onOpenDemo: () => void;
}

export function LandingNavbar({ onOpenDemo }: LandingNavbarProps) {
  const [productMenuOpen, setProductMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setProductMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProductMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-950/95"
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:h-24 sm:px-6 lg:px-8">
        <a
          href={`${MARKETING_SITE_URL}/`}
          className="inline-flex shrink-0 items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
          aria-label="Yajamaan CRM home"
        >
          <BrandLogo className="h-12 w-auto object-contain sm:h-16" />
        </a>

        {/* Center navigation (desktop) */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          <div className="relative">
            <button
              type="button"
              onClick={() => setProductMenuOpen((prev) => !prev)}
              aria-expanded={productMenuOpen}
              className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              <span>Product</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${productMenuOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {productMenuOpen ? (
              <div className="animate-dropdown-in absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                {PRODUCT_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setProductMenuOpen(false)}
                    className="block rounded-lg px-3 py-2.5 transition-colors hover:bg-[#F5F1FA] dark:hover:bg-[#6B3FD6]/15"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-300">{item.description}</p>
                  </a>
                ))}
              </div>
            ) : null}
          </div>

          <a
            href="#segments"
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Solutions
          </a>
          <a
            href="#capabilities"
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Features
          </a>
          <a
            href="#marketing-comms"
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Integrations
          </a>
          <a
            href="#pricing"
            className="rounded-md px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            Pricing
          </a>
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-2.5">
          <ThemeToggle />

          <button
            type="button"
            onClick={onOpenDemo}
            className="hidden h-9 items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#5831B8] sm:inline-flex cursor-pointer"
          >
            Request a Demo
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen ? (
        <div className="animate-dropdown-in border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 lg:hidden">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-300">
                Product &amp; Navigation
              </p>
              {PRODUCT_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-2 py-2 text-sm font-medium text-slate-800 hover:bg-[#F5F1FA] dark:text-slate-100 dark:hover:bg-[#6B3FD6]/20"
                >
                  {item.label}
                </a>
              ))}
              <a
                href="#segments"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-2 py-2 text-sm font-medium text-slate-800 hover:bg-[#F5F1FA] dark:text-slate-100 dark:hover:bg-[#6B3FD6]/20"
              >
                Solutions
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-2 py-2 text-sm font-medium text-slate-800 hover:bg-[#F5F1FA] dark:text-slate-100 dark:hover:bg-[#6B3FD6]/20"
              >
                Pricing
              </a>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenDemo();
                }}
                className="inline-flex h-10 w-full items-center justify-center rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white hover:bg-[#5831B8] cursor-pointer"
              >
                Request a Demo
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
