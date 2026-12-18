import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/BrandLogo';
import { LOCAL_ROUTES } from '@/config/domains';

const CURRENT_YEAR = new Date().getFullYear();

export function LandingFooter() {
  return (
    <footer className="bg-white py-12 text-slate-700 dark:bg-slate-950 dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              to={LOCAL_ROUTES.home}
              aria-label="Yajamaan CRM home"
              className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
            >
              <BrandLogo className="h-14 w-auto object-contain sm:h-20" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              One CRM. Every Business. A multi-tenant customer relationship and marketing
              intelligence platform developed by Clixhora.
            </p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Company: Clixhora
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Product
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a
                  href="#featured-showcase"
                  className="hover:text-[#6B3FD6] dark:hover:text-purple-300"
                >
                  Product Showcase
                </a>
              </li>
              <li>
                <a href="#capabilities" className="hover:text-[#6B3FD6] dark:hover:text-purple-300">
                  Features
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-[#6B3FD6] dark:hover:text-purple-300">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#request-demo" className="hover:text-[#6B3FD6] dark:hover:text-purple-300">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Legal &amp; CRM Access
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  to="/privacy-policy"
                  className="hover:text-[#6B3FD6] dark:hover:text-purple-300"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#6B3FD6] dark:hover:text-purple-300">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link
                  to={LOCAL_ROUTES.login}
                  className="font-semibold text-[#6B3FD6] hover:underline dark:text-purple-300"
                >
                  Login to CRM
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center">
          <p>&copy; {CURRENT_YEAR} Clixhora. All rights reserved.</p>
          <p>Yajamaan CRM · Built by Clixhora</p>
        </div>
      </div>
    </footer>
  );
}
