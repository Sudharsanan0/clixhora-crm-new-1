import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth, type PortalType } from '@/lib/auth-context';
import { derivePortalTypeFromRole } from '@/lib/roles';
import { supabase } from '@/lib/supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const WAIT_RETRY_MESSAGE = 'Please wait a minute and try again.';
export const FORBIDDEN_MEMBERS_MESSAGE = "You don't have access to this list";
export const UNABLE_TO_LOAD_MEMBERS_MESSAGE = 'Unable to load members';
const UNABLE_TO_PROCESS_MESSAGE = 'Unable to process invitation';

interface OrgRole {
  id: string;
  key: string;
  name: string;
}

interface MemberRow {
  id: string;
  userId: string;
  name: string;
  email: string;
  roleName: string;
  roleKey: string;
  portalType: PortalType;
  status: string;
}

interface RawDirectoryMember {
  membership_id: string;
  user_id: string;
  full_name: string | null;
  email: string;
  role_key: string;
  role_name: string;
  portal_type: PortalType;
  status: string;
  created_at: string;
}

async function fetchEmployeesDirectory(orgId: string): Promise<
  | { ok: true; members: MemberRow[]; roles: OrgRole[] }
  | { ok: false; message: string }
> {
  const [directoryRes, rolesRes] = await Promise.all([
    (
      supabase.rpc as unknown as (
        fn: string,
        args: { p_org: string },
      ) => Promise<{ data: unknown; error: { code?: unknown; message?: string } | null }>
    )('org_member_directory', { p_org: orgId }),
    supabase
      .from('roles')
      .select('id, key, name')
      .eq('organization_id', orgId)
      .order('name', { ascending: true }),
  ]);

  if (directoryRes.error) {
    const code = (directoryRes.error as { code?: unknown }).code;
    return {
      ok: false,
      message: code === '42501' ? FORBIDDEN_MEMBERS_MESSAGE : UNABLE_TO_LOAD_MEMBERS_MESSAGE,
    };
  }

  if (rolesRes.error) {
    return {
      ok: false,
      message: UNABLE_TO_LOAD_MEMBERS_MESSAGE,
    };
  }

  const rawDirectory = (Array.isArray(directoryRes.data)
    ? directoryRes.data
    : []) as unknown as RawDirectoryMember[];
  const rawRoles = (Array.isArray(rolesRes.data) ? rolesRes.data : []) as unknown as OrgRole[];

  const mappedMembers: MemberRow[] = rawDirectory.map((row) => {
    const trimmedName = row.full_name?.trim() ?? '';
    return {
      id: row.membership_id,
      userId: row.user_id,
      name: trimmedName || row.email,
      email: row.email,
      roleName: row.role_name || row.role_key || 'Unknown',
      roleKey: row.role_key ?? '',
      portalType: row.portal_type,
      status: row.status,
    };
  });

  return { ok: true, members: mappedMembers, roles: rawRoles };
}

function getStatusBadgeClasses(status: string): string {
  switch (status) {
    case 'active':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-900/60';
    case 'invited':
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-900/60';
    case 'deactivated':
      return 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700';
  }
}

async function parseInvokeError(error: unknown): Promise<{ status: number | null; message: string }> {
  let status: number | null = null;
  let serverMessage: string | null = null;

  if (error && typeof error === 'object') {
    const errObj = error as { status?: unknown; context?: unknown; message?: unknown };
    if (typeof errObj.status === 'number') {
      status = errObj.status;
    }

    const ctx = errObj.context;
    if (ctx && typeof ctx === 'object') {
      const ctxObj = ctx as { status?: unknown; json?: () => Promise<unknown> };
      if (typeof ctxObj.status === 'number') {
        status = ctxObj.status;
      }
      if (typeof ctxObj.json === 'function') {
        try {
          const body = (await ctxObj.json()) as { error?: unknown; message?: unknown };
          if (typeof body?.error === 'string' && body.error.trim()) {
            serverMessage = body.error.trim();
          } else if (typeof body?.message === 'string' && body.message.trim()) {
            serverMessage = body.message.trim();
          }
        } catch {
          // Response body may not be JSON.
        }
      }
    }
  }

  if (status === 429 || status === 500) {
    return { status, message: WAIT_RETRY_MESSAGE };
  }

  // Changed per QA B-5: show server message ONLY for 201 (success) and 409 (already a member).
  if ((status === 201 || status === 409) && serverMessage) {
    return { status, message: serverMessage };
  }

  return { status, message: UNABLE_TO_PROCESS_MESSAGE };
}

export function EmployeesPage() {
  const emailId = useId();
  const roleId = useId();
  const dialogTitleId = useId();
  const { portalAccess } = useAuth();

  const currentOrg = useMemo(() => {
    const orgs = portalAccess?.organizations ?? [];
    return orgs.find((org) => org.portal_type === 'admin') ?? null;
  }, [portalAccess]);

  const [members, setMembers] = useState<MemberRow[]>([]);
  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [loading, setLoading] = useState(() => currentOrg !== null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [selectedRoleKey, setSelectedRoleKey] = useState('');
  const [sending, setSending] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);

  const invitableRoles = useMemo(
    () => roles.filter((role) => role.key !== 'owner'),
    [roles],
  );

  const applyDirectoryResult = useCallback(
    (
      result:
        | { ok: true; members: MemberRow[]; roles: OrgRole[] }
        | { ok: false; message: string },
    ) => {
      if (!result.ok) {
        setLoadError(result.message);
        setMembers([]);
        setRoles([]);
        return;
      }

      setLoadError(null);
      setRoles(result.roles);
      setMembers(result.members);
      setSelectedRoleKey((prev) => {
        if (prev && result.roles.some((r) => r.key === prev && r.key !== 'owner')) {
          return prev;
        }
        const firstInvitable = result.roles.find((r) => r.key !== 'owner');
        return firstInvitable?.key ?? '';
      });
    },
    [],
  );

  const loadData = useCallback(async () => {
    if (!currentOrg) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const result = await fetchEmployeesDirectory(currentOrg.id);
      applyDirectoryResult(result);
    } catch {
      setLoadError(UNABLE_TO_LOAD_MEMBERS_MESSAGE);
      setMembers([]);
      setRoles([]);
    } finally {
      setLoading(false);
    }
  }, [applyDirectoryResult, currentOrg]);

  useEffect(() => {
    if (!currentOrg) return;

    let active = true;
    fetchEmployeesDirectory(currentOrg.id)
      .then((result) => {
        if (!active) return;
        applyDirectoryResult(result);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoadError(UNABLE_TO_LOAD_MEMBERS_MESSAGE);
        setMembers([]);
        setRoles([]);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyDirectoryResult, currentOrg]);

  function openInviteDialog() {
    setInviteEmail('');
    setInviteError(null);
    setInviteSuccess(null);
    if (!selectedRoleKey && invitableRoles.length > 0) {
      setSelectedRoleKey(invitableRoles[0].key);
    }
    setDialogOpen(true);
  }

  function closeInviteDialog() {
    if (sending) return;
    setDialogOpen(false);
    setInviteError(null);
  }

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentOrg || sending) return;

    const trimmedEmail = inviteEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setInviteError('Please enter a valid email address.');
      return;
    }
    if (!selectedRoleKey || selectedRoleKey === 'owner') {
      setInviteError('Please select a valid role.');
      return;
    }

    setSending(true);
    setInviteError(null);
    setInviteSuccess(null);

    const portalType = derivePortalTypeFromRole(selectedRoleKey);

    try {
      const { data, error } = await supabase.functions.invoke('invite-employee', {
        body: {
          organizationId: currentOrg.id,
          email: trimmedEmail,
          roleKey: selectedRoleKey,
          portalType,
        },
      });

      if (error) {
        const parsed = await parseInvokeError(error);
        setInviteError(parsed.message);
        return;
      }

      const payload = (data ?? {}) as { message?: unknown };
      const message =
        typeof payload.message === 'string' && payload.message.trim()
          ? payload.message.trim()
          : 'Invitation sent';

      setInviteSuccess(message);
      setDialogOpen(false);
      await loadData();
    } catch {
      // Changed per QA B-5: network/unknown errors show the generic fallback message.
      setInviteError(UNABLE_TO_PROCESS_MESSAGE);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Employees
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {currentOrg
              ? `Manage members and invitations for ${currentOrg.name}.`
              : 'Manage workspace members and invitations.'}
          </p>
        </div>

        <Button
          type="button"
          onClick={openInviteDialog}
          disabled={!currentOrg}
          className="inline-flex h-10 items-center justify-center gap-2 bg-[#6B3FD6] px-4 text-sm font-semibold text-white hover:bg-[#5831B8] disabled:opacity-60"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Invite employee</span>
        </Button>
      </div>

      {inviteSuccess ? (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          {inviteSuccess}
        </div>
      ) : null}

      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white">
            Team members
          </CardTitle>
          <CardDescription className="text-slate-600 dark:text-slate-300">
            Access is enforced by workspace Row Level Security policies.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p
              role="status"
              aria-live="polite"
              className="py-8 text-center text-sm text-slate-500 dark:text-slate-300"
            >
              Loading members…
            </p>
          ) : loadError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
            >
              {loadError}
            </div>
          ) : members.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-300">
              No members found for this workspace yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Role</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.map((member) => (
                    <tr key={member.id}>
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">
                        {member.name}
                      </td>
                      <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                        {member.email}
                      </td>
                      <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">
                        {member.roleName}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${getStatusBadgeClasses(member.status)}`}
                        >
                          {member.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {dialogOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={dialogTitleId}
        >
          <Card className="w-full max-w-md border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
              <div className="space-y-1">
                <CardTitle
                  id={dialogTitleId}
                  className="text-xl font-bold text-slate-900 dark:text-white"
                >
                  Invite employee
                </CardTitle>
                <CardDescription className="text-slate-600 dark:text-slate-300">
                  Send an email invitation to join {currentOrg?.name ?? 'your workspace'}.
                </CardDescription>
              </div>
              <button
                type="button"
                onClick={closeInviteDialog}
                aria-label="Close invite dialog"
                disabled={sending}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleInviteSubmit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor={emailId}>Email</Label>
                  <Input
                    id={emailId}
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="teammate@company.com"
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                    disabled={sending}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={roleId}>Role</Label>
                  <select
                    id={roleId}
                    name="role"
                    value={selectedRoleKey}
                    onChange={(event) => setSelectedRoleKey(event.target.value)}
                    disabled={sending || invitableRoles.length === 0}
                    className="flex h-11 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                  >
                    {invitableRoles.map((role) => (
                      <option key={role.id} value={role.key}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>

                {inviteError ? (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200"
                  >
                    {inviteError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeInviteDialog}
                    disabled={sending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={sending || invitableRoles.length === 0}
                    className="bg-[#6B3FD6] text-white hover:bg-[#5831B8] disabled:opacity-60"
                  >
                    {sending ? 'Sending…' : 'Send invitation'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

