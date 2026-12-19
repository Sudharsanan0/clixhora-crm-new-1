import { Link } from 'react-router-dom';
import { ArrowLeft, Clock } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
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
  backToPath = '/login',
  backToLabel = 'Back to Organization Admin Login',
}: Stage3PlaceholderPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9FC] text-[#252238] dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-[#E9E5EF] bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6B3FD6]"
          >
            <BrandLogo className="h-10 w-auto object-contain sm:h-12" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <span className="rounded-full border border-[#E9E5EF] bg-[#F5F1FA] px-2.5 py-1 text-xs font-medium text-[#252238] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              Stage 1 Static UI
            </span>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <Card className="w-full max-w-md border-[#E9E5EF] bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="space-y-2">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5B85C]/50 bg-[#F5F1FA] px-2.5 py-1 text-xs font-medium text-[#252238] dark:border-[#E5B85C]/30 dark:bg-slate-800 dark:text-amber-200">
              <Clock className="h-3.5 w-3.5 text-[#E5B85C]" aria-hidden="true" />
              <span>Coming in Stage 3</span>
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white">
              {title}
            </CardTitle>
            <CardDescription className="text-[#777486] dark:text-slate-300">{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              to={backToPath}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[#6B3FD6] px-4 text-sm font-medium text-white transition-colors hover:bg-[#5831B8]"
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

