const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_PORTALS = new Set(["admin", "employee"]);

export const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://clixhora-crm-new-1.vercel.app",
];

export const MSG_INVITATION_SENT = "Invitation sent";
export const MSG_ALREADY_MEMBER = "This person already belongs to this workspace";
export const MSG_UNABLE = "Unable to process invitation";

// Base CORS headers (never includes wildcard '*'). Origin is added per-request only when matched.
export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
};

export function parseAllowedOrigins(rawEnv?: string | null): string[] {
  if (!rawEnv || rawEnv.trim() === "") {
    return [...DEFAULT_ALLOWED_ORIGINS];
  }
  const parsed = rawEnv
    .split(",")
    .map((entry) => entry.trim().replace(/\/+$/, ""))
    .filter((entry) => entry.length > 0);
  return parsed.length > 0 ? parsed : [...DEFAULT_ALLOWED_ORIGINS];
}

export function buildCorsHeaders(
  req: Request,
  allowedOrigins: string[],
): { headers: Record<string, string>; originAllowed: boolean; hasOrigin: boolean } {
  const originHeader = req.headers.get("origin");
  if (!originHeader) {
    return {
      headers: { ...corsHeaders },
      originAllowed: false,
      hasOrigin: false,
    };
  }

  const normalizedOrigin = originHeader.trim().replace(/\/+$/, "");
  const allowed = allowedOrigins.some(
    (entry) => entry.trim().replace(/\/+$/, "") === normalizedOrigin,
  );

  if (!allowed) {
    return {
      headers: { ...corsHeaders },
      originAllowed: false,
      hasOrigin: true,
    };
  }

  return {
    headers: {
      ...corsHeaders,
      "Access-Control-Allow-Origin": originHeader,
    },
    originAllowed: true,
    hasOrigin: true,
  };
}

export interface InviteCallerClient {
  auth: {
    getUser(): Promise<{
      data: { user: { id: string; email?: string | null } | null };
      error: { message: string } | null;
    }>;
  };
  rpc(
    fn: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: { message: string; code?: string } | null }>;
}

export interface InviteAnonClient {
  auth: {
    signInWithOtp(params: {
      email: string;
      options?: { shouldCreateUser?: boolean; emailRedirectTo?: string };
    }): Promise<{
      data: unknown;
      error: { message: string; status?: number } | null;
    }>;
  };
}

export interface InviteAdminTableQuery {
  select(columns: string): {
    eq(col: string, val: unknown): {
      eq(col2: string, val2: unknown): {
        maybeSingle(): Promise<{
          data: Record<string, unknown> | null;
          error: { message: string; code?: string } | null;
        }>;
      };
    };
  };
}

export interface InviteAdminClient {
  auth: {
    admin: {
      inviteUserByEmail(
        email: string,
        options?: { redirectTo?: string },
      ): Promise<{
        data: { user: { id: string; email?: string | null } | null };
        error: { message: string; status?: number } | null;
      }>;
      deleteUser?(userId: string): Promise<{
        data: unknown;
        error: { message: string; status?: number } | null;
      }>;
    };
  };
  rpc?(
    fn: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: { message: string; code?: string } | null }>;
  from?(table: string): InviteAdminTableQuery | Record<string, unknown>;
}

export interface InviteDeps {
  siteUrl: string;
  allowedOrigins?: string[];
  createCallerClient(authHeader: string): InviteCallerClient;
  createAdminClient(): InviteAdminClient;
  createAnonClient?(): InviteAnonClient;
}

function jsonResponse(
  status: number,
  body: Record<string, unknown>,
  headers: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
  });
}

function logFailure(stage: string, detail?: string | number | null): void {
  // Never log secrets, authorization tokens, or user email addresses.
  console.error("[invite-employee]", { stage, detail: detail ?? "none" });
}

function roleMatchesPortal(roleKey: string, portalType: string): boolean {
  if (roleKey === "owner" || roleKey === "admin") {
    return portalType === "admin";
  }
  return portalType === "employee";
}

export async function handleInviteEmployee(
  req: Request,
  deps: InviteDeps,
): Promise<Response> {
  const allowedOrigins = deps.allowedOrigins ?? DEFAULT_ALLOWED_ORIGINS;
  const cors = buildCorsHeaders(req, allowedOrigins);

  if (req.method === "OPTIONS") {
    if (cors.hasOrigin && !cors.originAllowed) {
      return new Response(null, { status: 403, headers: cors.headers });
    }
    return new Response(null, { status: 204, headers: cors.headers });
  }

  if (cors.hasOrigin && !cors.originAllowed) {
    logFailure("cors_rejected");
    return jsonResponse(403, { error: MSG_UNABLE }, cors.headers);
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: MSG_UNABLE }, cors.headers);
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ") || authHeader.slice(7).trim().length === 0) {
    return jsonResponse(401, { error: MSG_UNABLE }, cors.headers);
  }

  let callerClient: InviteCallerClient;
  let adminClient: InviteAdminClient;
  try {
    callerClient = deps.createCallerClient(authHeader);
    adminClient = deps.createAdminClient();
  } catch {
    logFailure("client_init_failed");
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }

  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) {
    logFailure("auth_get_user_failed");
    return jsonResponse(401, { error: MSG_UNABLE }, cors.headers);
  }
  const callerUserId = callerData.user.id;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }

  if (typeof payload !== "object" || payload === null) {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }

  const raw = payload as Record<string, unknown>;
  const organizationId =
    typeof raw.organizationId === "string" ? raw.organizationId.trim() : "";
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  const roleKey = typeof raw.roleKey === "string" ? raw.roleKey.trim() : "";
  const portalType =
    typeof raw.portalType === "string" ? raw.portalType.trim() : "";

  if (!UUID_RE.test(organizationId)) {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }
  if (!EMAIL_RE.test(email) || email.length > 320) {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }
  if (!roleKey || roleKey === "owner" || roleKey.length > 64) {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }
  if (!ALLOWED_PORTALS.has(portalType)) {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }
  if (!roleMatchesPortal(roleKey, portalType)) {
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }

  // Enforce tenant admin authorization using the caller's JWT via RPC.
  const { data: isAdmin, error: adminCheckError } = await callerClient.rpc(
    "is_org_admin",
    { org: organizationId },
  );
  if (adminCheckError) {
    logFailure("is_org_admin_rpc_failed", adminCheckError.code);
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }
  if (isAdmin !== true) {
    logFailure("is_org_admin_denied");
    return jsonResponse(403, { error: MSG_UNABLE }, cors.headers);
  }

  if (typeof adminClient.rpc !== "function" || typeof adminClient.from !== "function") {
    logFailure("admin_client_unavailable");
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }

  // FIX 2a: Validate roleKey exists in public.roles for organizationId and matches portalType
  // BEFORE any auth user creation or email send.
  const rolesTable = adminClient.from("roles") as InviteAdminTableQuery;
  if (typeof rolesTable?.select !== "function") {
    logFailure("roles_query_unavailable");
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }

  const { data: roleRow, error: roleLookupError } = await rolesTable
    .select("id, key")
    .eq("organization_id", organizationId)
    .eq("key", roleKey)
    .maybeSingle();

  if (roleLookupError) {
    logFailure("role_lookup_failed", roleLookupError.code);
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }
  if (
    !roleRow ||
    typeof roleRow.id !== "string" ||
    typeof roleRow.key !== "string" ||
    roleRow.key === "owner" ||
    !roleMatchesPortal(roleRow.key, portalType)
  ) {
    logFailure("invalid_role_for_org_or_portal");
    return jsonResponse(400, { error: MSG_UNABLE }, cors.headers);
  }

  const cleanSiteUrl = deps.siteUrl.replace(/\/+$/, "");
  const redirectPath =
    portalType === "admin" ? "/organization/accept-invite" : "/employee/accept-invite";
  const redirectTo = `${cleanSiteUrl}${redirectPath}`;

  // Step 1: Safely check whether an auth user already exists for this email.
  const { data: foundUserId, error: lookupError } = await adminClient.rpc(
    "find_auth_user_id_by_email",
    { p_email: email },
  );
  if (lookupError) {
    logFailure("find_auth_user_failed", lookupError.code);
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }

  const existingUserId =
    typeof foundUserId === "string" && foundUserId.length > 0 ? foundUserId : null;

  // Step 2: Existing auth user flow (no inviteUserByEmail, no deleteUser on failure).
  if (existingUserId !== null) {
    const membershipsTable = adminClient.from(
      "organization_memberships",
    ) as InviteAdminTableQuery;
    const { data: existingMembership, error: membershipLookupError } =
      await membershipsTable
        .select("id, status, role_id, portal_type")
        .eq("organization_id", organizationId)
        .eq("user_id", existingUserId)
        .maybeSingle();

    if (membershipLookupError) {
      logFailure("membership_lookup_failed", membershipLookupError.code);
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }

    if (typeof deps.createAnonClient !== "function") {
      logFailure("anon_client_unavailable");
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }

    let anonClient: InviteAnonClient;
    try {
      anonClient = deps.createAnonClient();
    } catch {
      logFailure("anon_client_init_failed");
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }

    // FIX 2c + Requirement 3: Re-inviting an 'invited' member updates role/portal atomically
    // with an audit log if changed, and resends the sign-in email without creating a duplicate row.
    if (existingMembership) {
      if (existingMembership.status !== "invited" || typeof existingMembership.id !== "string") {
        return jsonResponse(409, { error: MSG_ALREADY_MEMBER }, cors.headers);
      }

      const roleChanged =
        (typeof existingMembership.role_id === "string" &&
          existingMembership.role_id !== roleRow.id) ||
        (typeof existingMembership.portal_type === "string" &&
          existingMembership.portal_type !== portalType);

      if (roleChanged) {
        const { data: updatedMembershipId, error: updateError } = await adminClient.rpc(
          "update_invited_membership_role",
          {
            p_org: organizationId,
            p_user: existingUserId,
            p_role_key: roleKey,
            p_portal_type: portalType,
            p_updated_by: callerUserId,
          },
        );
        if (
          updateError ||
          typeof updatedMembershipId !== "string" ||
          updatedMembershipId.length === 0
        ) {
          if (updateError?.message?.includes("ALREADY_WORKSPACE_MEMBER")) {
            return jsonResponse(409, { error: MSG_ALREADY_MEMBER }, cors.headers);
          }
          logFailure("update_invited_membership_role_failed", updateError?.code);
          return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
        }
      }

      const { error: resendError } = await anonClient.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      });
      if (resendError) {
        logFailure("resend_otp_failed", resendError.status);
        return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
      }

      return jsonResponse(
        201,
        {
          message: MSG_INVITATION_SENT,
          membershipId: existingMembership.id,
          organizationId,
          roleKey,
          portalType,
          status: "invited",
        },
        cors.headers,
      );
    }

    const { data: membershipId, error: createError } = await adminClient.rpc(
      "create_invited_membership",
      {
        p_org: organizationId,
        p_user: existingUserId,
        p_role_key: roleKey,
        p_portal_type: portalType,
        p_invited_by: callerUserId,
      },
    );

    if (createError || typeof membershipId !== "string" || membershipId.length === 0) {
      if (createError?.message?.includes("ALREADY_WORKSPACE_MEMBER")) {
        return jsonResponse(409, { error: MSG_ALREADY_MEMBER }, cors.headers);
      }
      logFailure("create_invited_membership_failed", createError?.code);
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }

    // FIX 1: Actually send sign-in OTP/magic-link email via anon client (never generateLink).
    const { error: otpError } = await anonClient.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
    });
    if (otpError) {
      logFailure("send_otp_failed", otpError.status);
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }

    return jsonResponse(
      201,
      {
        message: MSG_INVITATION_SENT,
        membershipId,
        organizationId,
        roleKey,
        portalType,
        status: "invited",
      },
      cors.headers,
    );
  }

  // Step 3: Brand-new auth user flow (inviteUserByEmail + create_invited_membership + rollback deleteUser on failure).
  const { data: inviteData, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(email, { redirectTo });

  if (inviteError || !inviteData.user) {
    logFailure("invite_user_by_email_failed", inviteError?.status);
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }
  const newUserId = inviteData.user.id;

  const { data: membershipId, error: createError } = await adminClient.rpc(
    "create_invited_membership",
    {
      p_org: organizationId,
      p_user: newUserId,
      p_role_key: roleKey,
      p_portal_type: portalType,
      p_invited_by: callerUserId,
    },
  );

  if (createError || typeof membershipId !== "string" || membershipId.length === 0) {
    // FIX 2b: Compensating delete of the brand-new auth user so no orphan user remains.
    if (typeof adminClient.auth.admin.deleteUser === "function") {
      try {
        const { error: deleteError } = await adminClient.auth.admin.deleteUser(newUserId);
        if (deleteError) {
          logFailure("rollback_delete_user_failed", deleteError.status);
        }
      } catch {
        logFailure("rollback_delete_user_threw");
      }
    }

    if (createError?.message?.includes("ALREADY_WORKSPACE_MEMBER")) {
      return jsonResponse(409, { error: MSG_ALREADY_MEMBER }, cors.headers);
    }
    logFailure("create_invited_membership_failed", createError?.code);
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
  }

  // Response intentionally omits user existence details, email, tokens, or secrets.
  return jsonResponse(
    201,
    {
      message: MSG_INVITATION_SENT,
      membershipId,
      organizationId,
      roleKey,
      portalType,
      status: "invited",
    },
    cors.headers,
  );
}
