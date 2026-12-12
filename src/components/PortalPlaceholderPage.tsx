import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export interface PortalPlaceholderPageProps {
  portalTitle: string;
  groupHeading: string;
  pageTitle: string;
  loginPath: string;
  isLogout?: boolean;
}

export function PortalPlaceholderPage({
  portalTitle,
  groupHeading,
  pageTitle,
  loginPath,
  isLogout = false,
}: PortalPlaceholderPageProps) {
  return (
    <section aria-labelledby="portal-page-heading" className="space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {portalTitle} · {groupHeading}
        </p>
        <h1 id="portal-page-heading" className="text-2xl font-bold tracking-tight text-slate-950">
          {pageTitle}
        </h1>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Not connected yet</span>
          </div>
          <CardTitle className="pt-2 text-lg text-slate-950">
            {isLogout
              ? 'Session logout is not connected yet (Stage 3)'
              : `${pageTitle} screen is not connected yet`}
          </CardTitle>
          <CardDescription className="text-slate-600">
            Stage 1 delivers the static responsive navigation shell only. Authentication, database
            queries, and role/module permissions connect in Stages 3–6.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Link
            to={loginPath}
            className="inline-flex h-10 items-center justify-center rounded-md bg-slate-950 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            {isLogout ? 'Go to login page' : `View ${portalTitle} login`}
          </Link>
        </CardContent>
      </Card>
    </section>
  );
}
