import { Link } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export interface Stage3PlaceholderPageProps {
  title: string;
  description: string;
  backToPath?: string;
  backToLabel?: string;
}

export function Stage3PlaceholderPage({
  title,
  description,
  backToPath = '/organization/login',
  backToLabel = 'Back to Organization Admin Login',
}: Stage3PlaceholderPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-md text-sm font-semibold text-slate-900 hover:text-blue-700"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-950 text-xs font-bold text-white">
              C
            </span>
            <span>Clixhora CRM</span>
          </Link>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            Stage 1 Static UI
          </span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm">
          <CardHeader className="space-y-2">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Coming in Stage 3</span>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-950">
              {title}
            </CardTitle>
            <CardDescription className="text-slate-600">{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to={backToPath}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-950 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{backToLabel}</span>
            </Link>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

