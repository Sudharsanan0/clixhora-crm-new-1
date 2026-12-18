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
      generateLink?(params: {
        type: "magiclink";
        email: string;
        options?: { redirectTo?: string };
      }): Promise<{
        data: unknown;
        error: { message: string; status?: number } | null;
      }>;
    };
  };
  rpc?(
    fn: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: { message: string; code?: string } | null }>;
  from?(table: string): unknown;
}

export interface InviteDeps {
  siteUrl: string;
  allowedOrigins?: string[];
  createCallerClient(authHeader: string): InviteCallerClient;
  createAdminClient(): InviteAdminClient;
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
  if (
    (roleKey === "admin" && portalType !== "admin") ||
    (roleKey !== "admin" && portalType !== "employee")
  ) {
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

  if (typeof adminClient.rpc !== "function") {
    logFailure("admin_rpc_unavailable");
    return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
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

  let targetUserId = typeof foundUserId === "string" && foundUserId.length > 0
    ? foundUserId
    : null;
  const userAlreadyExisted = targetUserId !== null;

  if (!userAlreadyExisted) {
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, { redirectTo });

    if (inviteError || !inviteData.user) {
      logFailure("invite_user_by_email_failed", inviteError?.status);
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }
    targetUserId = inviteData.user.id;
  }

  // Step 2: Atomically insert/re-invite membership + audit log in one SQL transaction.
  const { data: membershipId, error: createError } = await adminClient.rpc(
    "create_invited_membership",
    {
      p_org: organizationId,
      p_user: targetUserId,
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

  // Step 3: Existing user (not yet in this org) receives a sign-in magic link instead of inviteUserByEmail.
  if (userAlreadyExisted && typeof adminClient.auth.admin.generateLink === "function") {
    const { error: linkError } = await adminClient.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo },
    });
    if (linkError) {
      logFailure("generate_magic_link_failed", linkError.status);
      return jsonResponse(500, { error: MSG_UNABLE }, cors.headers);
    }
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
