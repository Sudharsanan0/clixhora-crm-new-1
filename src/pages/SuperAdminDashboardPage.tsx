import { useEffect, useState } from 'react';
import { Building2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';

export interface PlatformOrganizationRow {
  id: string;
  name: string;
  status: string;
  trial_ends_at: string | null;
  created_at: string;
  member_count: number;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
});

function formatDate(value: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return DATE_FORMATTER.format(parsed);
}

function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case 'active':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200';
    case 'trialing':
      return 'border-purple-200 bg-[#F5F1FA] text-[#6B3FD6] dark:border-purple-900/60 dark:bg-purple-950/50 dark:text-purple-200';
    case 'suspended':
      return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200';
    case 'deactivated':
      return 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
  }
}

function normalizeRows(data: unknown): PlatformOrganizationRow[] {
  if (!Array.isArray(data)) return [];
  return data
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : '',
      name: typeof item.name === 'string' ? item.name : '—',
      status: typeof item.status === 'string' ? item.status : 'unknown',
      trial_ends_at: typeof item.trial_ends_at === 'string' ? item.trial_ends_at : null,
      created_at: typeof item.created_at === 'string' ? item.created_at : '',
      member_count:
        typeof item.member_count === 'number'
          ? item.member_count
          : typeof item.member_count === 'string'
            ? Number(item.member_count) || 0
            : 0,
    }));
}

function toSafeErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const err = error as { code?: unknown; message?: unknown };
    if (err.code === '42501') {
      return 'Access denied';
    }
    if (typeof err.message === 'string' && /forbidden|permission denied|access denied/i.test(err.message)) {
      return 'Access denied';
    }
  }
  return 'Unable to load organizations';
}

export function SuperAdminDashboardPage() {
  const [rows, setRows] = useState<PlatformOrganizationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadOrganizations() {
      setLoading(true);
      setError(null);

      try {
        const { data, error: rpcError } = await supabase.rpc('platform_list_organizations');
        if (!active) return;

        if (rpcError) {
          setRows([]);
          setError(toSafeErrorMessage(rpcError));
          return;
        }

        setRows(normalizeRows(data));
      } catch {
        if (!active) return;
        setRows([]);
        setError('Unable to load organizations');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadOrganizations();

    return () => {
      active = false;
    };
  }, [reloadTick]);

  return (
    <section aria-labelledby="super-admin-dashboard-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#777486] dark:text-slate-300">
            Super Admin · Platform Overview
          </p>
          <h1
            id="super-admin-dashboard-heading"
            className="text-2xl font-bold tracking-tight text-[#252238] dark:text-white"
          >
            Dashboard
          </h1>
          <p className="text-sm text-[#777486] dark:text-slate-300">
            Organizations registered on Yajamaan CRM.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setReloadTick((prev) => prev + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2"
        >
          <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </div>

      <Card className="border-[#E9E5EF] bg-white dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#6B3FD6]" aria-hidden="true" />
            <CardTitle className="text-lg text-[#252238] dark:text-white">Organizations</CardTitle>
          </div>
          <CardDescription className="text-[#777486] dark:text-slate-300">
            Read-only overview from the database. Active member counts only; no personal data is
            shown here.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {loading ? (
            <p role="status" className="py-8 text-center text-sm text-[#777486] dark:text-slate-300">
              Loading organizations…
            </p>
          ) : error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
            >
              {error}
            </p>
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#777486] dark:text-slate-300">
              No organizations found yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E9E5EF] text-xs font-semibold uppercase tracking-wider text-[#777486] dark:border-slate-800 dark:text-slate-300">
                    <th scope="col" className="px-3 py-3">
                      Name
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Trial ends
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Created
                    </th>
                    <th scope="col" className="px-3 py-3 text-right">
                      Members
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9E5EF] dark:divide-slate-800">
                  {rows.map((org) => (
                    <tr
                      key={org.id}
                      className="text-[#252238] hover:bg-[#FAF9FC] dark:text-slate-100 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-3 font-medium">{org.name}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadgeClasses(org.status)}`}
                        >
                          {org.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[#777486] dark:text-slate-300">
                        {formatDate(org.trial_ends_at)}
                      </td>
                      <td className="px-3 py-3 text-[#777486] dark:text-slate-300">
                        {formatDate(org.created_at)}
                      </td>
                      <td className="px-3 py-3 text-right font-medium tabular-nums">
                        {org.member_count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

