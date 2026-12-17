const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_PORTALS = new Set(["admin", "employee"]);

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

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
  ): Promise<{ data: unknown; error: { message: string } | null }>;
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
    };
  };
  from(table: string): {
    select(columns: string): {
      eq(col: string, val: unknown): {
        eq(col2: string, val2: unknown): {
          maybeSingle(): Promise<{
            data: Record<string, unknown> | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
    insert(values: Record<string, unknown>): {
      select(columns: string): {
        single(): Promise<{
          data: Record<string, unknown> | null;
          error: { message: string; code?: string } | null;
        }>;
      };
    };
  };
}

export interface InviteDeps {
  siteUrl: string;
  createCallerClient(authHeader: string): InviteCallerClient;
  createAdminClient(): InviteAdminClient;
}

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

export async function handleInviteEmployee(
  req: Request,
  deps: InviteDeps,
): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const authHeader = req.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ") || authHeader.slice(7).trim().length === 0) {
    return jsonResponse(401, { error: "Missing authorization bearer token" });
  }

  let callerClient: InviteCallerClient;
  let adminClient: InviteAdminClient;
  try {
    callerClient = deps.createCallerClient(authHeader);
    adminClient = deps.createAdminClient();
  } catch {
    return jsonResponse(500, { error: "Server configuration error" });
  }

  const { data: callerData, error: callerError } = await callerClient.auth.getUser();
  if (callerError || !callerData.user) {
    return jsonResponse(401, { error: "Invalid or expired authorization token" });
  }
  const callerUserId = callerData.user.id;

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return jsonResponse(400, { error: "Invalid JSON request body" });
  }

  if (typeof payload !== "object" || payload === null) {
    return jsonResponse(400, { error: "Request body must be a JSON object" });
  }

  const raw = payload as Record<string, unknown>;
  const organizationId =
    typeof raw.organizationId === "string" ? raw.organizationId.trim() : "";
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  const roleKey = typeof raw.roleKey === "string" ? raw.roleKey.trim() : "";
  const portalType =
    typeof raw.portalType === "string" ? raw.portalType.trim() : "";

  if (!UUID_RE.test(organizationId)) {
    return jsonResponse(400, { error: "Valid organizationId is required" });
  }
  if (!EMAIL_RE.test(email) || email.length > 320) {
    return jsonResponse(400, { error: "Valid email address is required" });
  }
  if (!roleKey || roleKey === "owner" || roleKey.length > 64) {
    return jsonResponse(400, { error: "Valid non-owner roleKey is required" });
  }
  if (!ALLOWED_PORTALS.has(portalType)) {
    return jsonResponse(400, { error: "portalType must be admin or employee" });
  }

  // Enforce tenant admin authorization using the caller's JWT via RPC.
  const { data: isAdmin, error: adminCheckError } = await callerClient.rpc(
    "is_org_admin",
    { org: organizationId },
  );
  if (adminCheckError) {
    return jsonResponse(500, { error: "Failed to verify organization permissions" });
  }
  if (isAdmin !== true) {
    return jsonResponse(403, { error: "Forbidden: organization admin access required" });
  }

  const { data: roleRow, error: roleError } = await adminClient
    .from("roles")
    .select("id, key")
    .eq("organization_id", organizationId)
    .eq("key", roleKey)
    .maybeSingle();

  if (roleError) {
    return jsonResponse(500, { error: "Failed to verify target role" });
  }
  if (!roleRow || typeof roleRow.id !== "string") {
    return jsonResponse(400, { error: "Role does not exist in target organization" });
  }

  const cleanSiteUrl = deps.siteUrl.replace(/\/+$/, "");
  const redirectPath =
    portalType === "admin" ? "/organization/accept-invite" : "/employee/accept-invite";
  const redirectTo = `${cleanSiteUrl}${redirectPath}`;

  const { data: inviteData, error: inviteError } =
    await adminClient.auth.admin.inviteUserByEmail(email, { redirectTo });

  if (inviteError || !inviteData.user) {
    const status = inviteError?.status === 422 ? 409 : 400;
    return jsonResponse(status, {
      error: inviteError?.message ?? "Unable to send invitation email",
    });
  }
  const invitedUserId = inviteData.user.id;

  const { data: existingMembership, error: existingErr } = await adminClient
    .from("organization_memberships")
    .select("id, status")
    .eq("organization_id", organizationId)
    .eq("user_id", invitedUserId)
    .maybeSingle();

  if (existingErr) {
    return jsonResponse(500, { error: "Failed to check existing membership" });
  }
  if (existingMembership) {
    return jsonResponse(409, { error: "User already has a membership in this organization" });
  }

  const { data: membershipRow, error: insertError } = await adminClient
    .from("organization_memberships")
    .insert({
      organization_id: organizationId,
      user_id: invitedUserId,
      role_id: roleRow.id,
      portal_type: portalType,
      status: "invited",
    })
    .select("id, organization_id, user_id, portal_type, status")
    .single();

  if (insertError || !membershipRow || typeof membershipRow.id !== "string") {
    return jsonResponse(500, { error: "Failed to create invited membership" });
  }

  const { error: auditError } = await adminClient
    .from("audit_logs")
    .insert({
      organization_id: organizationId,
      actor_user_id: callerUserId,
      action: "member.invited",
      entity_type: "organization_membership",
      entity_id: membershipRow.id,
      old_value: null,
      new_value: {
        email,
        role_key: roleKey,
        portal_type: portalType,
        status: "invited",
      },
      reason: "Invited via invite-employee Edge Function",
    })
    .select("id")
    .single();

  if (auditError) {
    return jsonResponse(500, { error: "Failed to record audit log" });
  }

  return jsonResponse(201, {
    membershipId: membershipRow.id,
    organizationId,
    userId: invitedUserId,
    email,
    roleKey,
    portalType,
    status: "invited",
  });
}
