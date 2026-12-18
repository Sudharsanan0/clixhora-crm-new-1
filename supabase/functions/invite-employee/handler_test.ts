import { assertEquals, assertFalse } from "jsr:@std/assert@1";
import {
  buildCorsHeaders,
  corsHeaders,
  DEFAULT_ALLOWED_ORIGINS,
  handleInviteEmployee,
  MSG_ALREADY_MEMBER,
  MSG_INVITATION_SENT,
  MSG_UNABLE,
  parseAllowedOrigins,
  type InviteAdminClient,
  type InviteCallerClient,
  type InviteDeps,
} from "./handler.ts";

const ORG_A = "11111111-1111-4111-8111-111111111101";
const ORG_B = "11111111-1111-4111-8111-111111111102";
const CALLER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const NEW_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9";
const EXISTING_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8";
const MEMBERSHIP_ID = "99999999-9999-4999-8999-999999999909";

interface MockOptions {
  callerUser?: { id: string; email?: string } | null;
  callerError?: { message: string } | null;
  adminOrgs?: Set<string>;
  existingUserIdByEmail?: Record<string, string>;
  alreadyMemberUserIds?: Set<string>;
  createMembershipRpcError?: { message: string; code?: string } | null;
  allowedOrigins?: string[];
}

function makeDeps(opts: MockOptions = {}) {
  const invitedCalls: Array<{ email: string; redirectTo?: string }> = [];
  const magicLinkCalls: Array<{ type: string; email: string; redirectTo?: string }> = [];
  const adminRpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const fromCalls: string[] = [];

  const adminOrgs = opts.adminOrgs ?? new Set([ORG_A]);
  const existingUsers = opts.existingUserIdByEmail ?? {};
  const alreadyMemberUserIds = opts.alreadyMemberUserIds ?? new Set<string>();

  const deps: InviteDeps = {
    siteUrl: "https://clixhora-crm-new-1.vercel.app/",
    allowedOrigins: opts.allowedOrigins ?? DEFAULT_ALLOWED_ORIGINS,
    createCallerClient(): InviteCallerClient {
      return {
        auth: {
          async getUser() {
            return {
              data: { user: opts.callerUser === undefined ? { id: CALLER_ID } : opts.callerUser },
              error: opts.callerError ?? null,
            };
          },
        },
        async rpc(fn: string, args: Record<string, unknown>) {
          if (fn === "is_org_admin") {
            return { data: adminOrgs.has(String(args.org)), error: null };
          }
          return { data: null, error: { message: `Unexpected RPC: ${fn}` } };
        },
      };
    },
    createAdminClient(): InviteAdminClient {
      return {
        auth: {
          admin: {
            async inviteUserByEmail(email: string, options?: { redirectTo?: string }) {
              invitedCalls.push({ email, redirectTo: options?.redirectTo });
              return {
                data: { user: { id: NEW_USER_ID, email } },
                error: null,
              };
            },
            async generateLink(params) {
              magicLinkCalls.push({
                type: params.type,
                email: params.email,
                redirectTo: params.options?.redirectTo,
              });
              return { data: { properties: { action_link: "https://example.invalid" } }, error: null };
            },
          },
        },
        async rpc(fn: string, args: Record<string, unknown>) {
          adminRpcCalls.push({ fn, args });
          if (fn === "find_auth_user_id_by_email") {
            const key = String(args.p_email ?? "").trim().toLowerCase();
            return { data: existingUsers[key] ?? null, error: null };
          }
          if (fn === "create_invited_membership") {
            if (opts.createMembershipRpcError) {
              return { data: null, error: opts.createMembershipRpcError };
            }
            const targetUserId = String(args.p_user ?? "");
            if (alreadyMemberUserIds.has(targetUserId)) {
              return {
                data: null,
                error: { message: "ALREADY_WORKSPACE_MEMBER", code: "P0001" },
              };
            }
            return { data: MEMBERSHIP_ID, error: null };
          }
          return { data: null, error: { message: "Unexpected admin RPC", code: "P0001" } };
        },
        from(table: string) {
          fromCalls.push(table);
          return {};
        },
      };
    },
  };

  return { deps, invitedCalls, magicLinkCalls, adminRpcCalls, fromCalls };
}

function makeRequest(
  body: unknown,
  authHeader: string | null = "Bearer valid-jwt",
  origin: string | null = "http://localhost:5173",
  method = "POST",
) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (authHeader !== null) {
    headers.set("Authorization", authHeader);
  }
  if (origin !== null) {
    headers.set("Origin", origin);
  }
  return new Request("http://localhost/functions/v1/invite-employee", {
    method,
    headers,
    body: method === "OPTIONS" ? null : JSON.stringify(body),
  });
}

Deno.test("rejects missing JWT with 401 generic error", async () => {
  const { deps } = makeDeps();
  const res = await handleInviteEmployee(
    makeRequest(
      {
        organizationId: ORG_A,
        email: "new.rep@example.com",
        roleKey: "sales_executive",
        portalType: "employee",
      },
      null,
    ),
    deps,
  );
  assertEquals(res.status, 401);
  assertEquals(await res.json(), { error: MSG_UNABLE });
});

Deno.test("rejects invalid JWT when auth.getUser fails with generic error", async () => {
  const { deps } = makeDeps({ callerUser: null, callerError: { message: "JWT expired" } });
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "new.rep@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 401);
  assertEquals(await res.json(), { error: MSG_UNABLE });
});

Deno.test("rejects non-admin caller with 403 generic error", async () => {
  const { deps, invitedCalls } = makeDeps({ adminOrgs: new Set() });
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "new.rep@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 403);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(invitedCalls.length, 0);
});

Deno.test("rejects admin inviting into another organization with 403 generic error", async () => {
  const { deps, invitedCalls } = makeDeps({ adminOrgs: new Set([ORG_A]) });
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_B,
      email: "new.rep@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 403);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(invitedCalls.length, 0);
});

Deno.test("rejects malformed email, invalid portalType, and role/portal mismatch with 400 generic error", async () => {
  const { deps, invitedCalls, adminRpcCalls } = makeDeps();

  for (const badPayload of [
    { organizationId: ORG_A, email: "not-an-email", roleKey: "sales_executive", portalType: "employee" },
    { organizationId: ORG_A, email: "a@b.com", roleKey: "sales_executive", portalType: "super_admin" },
    { organizationId: ORG_A, email: "a@b.com", roleKey: "sales_executive", portalType: "admin" },
    { organizationId: ORG_A, email: "a@b.com", roleKey: "admin", portalType: "employee" },
    { organizationId: ORG_A, email: "a@b.com", roleKey: "owner", portalType: "admin" },
  ]) {
    const res = await handleInviteEmployee(makeRequest(badPayload), deps);
    assertEquals(res.status, 400);
    assertEquals(await res.json(), { error: MSG_UNABLE });
  }
  assertEquals(invitedCalls.length, 0);
  assertEquals(adminRpcCalls.length, 0);
});

Deno.test("new user success path uses atomic create_invited_membership RPC and generic message", async () => {
  const { deps, invitedCalls, magicLinkCalls, adminRpcCalls, fromCalls } = makeDeps();
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "  New.Rep@Example.com ",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 201);

  const json = await res.json();
  assertEquals(json, {
    message: MSG_INVITATION_SENT,
    membershipId: MEMBERSHIP_ID,
    organizationId: ORG_A,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertFalse("email" in json);
  assertFalse("userId" in json);

  assertEquals(invitedCalls.length, 1);
  assertEquals(invitedCalls[0].email, "new.rep@example.com");
  assertEquals(
    invitedCalls[0].redirectTo,
    "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
  );
  assertEquals(magicLinkCalls.length, 0);
  assertEquals(adminRpcCalls.map((c) => c.fn), [
    "find_auth_user_id_by_email",
    "create_invited_membership",
  ]);
  assertEquals(fromCalls.length, 0);
});

Deno.test("admin invite targets /organization/accept-invite redirect", async () => {
  const { deps, invitedCalls } = makeDeps();
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "new.admin@example.com",
      roleKey: "admin",
      portalType: "admin",
    }),
    deps,
  );
  assertEquals(res.status, 201);
  assertEquals(
    invitedCalls[0].redirectTo,
    "https://clixhora-crm-new-1.vercel.app/organization/accept-invite",
  );
});

Deno.test("existing user (not yet member) skips inviteUserByEmail, calls create_invited_membership + magiclink, same response wording", async () => {
  const { deps, invitedCalls, magicLinkCalls, adminRpcCalls } = makeDeps({
    existingUserIdByEmail: { "already.registered@example.com": EXISTING_USER_ID },
  });

  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "already.registered@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 201);

  const json = await res.json();
  assertEquals(json, {
    message: MSG_INVITATION_SENT,
    membershipId: MEMBERSHIP_ID,
    organizationId: ORG_A,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertEquals(invitedCalls.length, 0);
  assertEquals(magicLinkCalls.length, 1);
  assertEquals(magicLinkCalls[0].type, "magiclink");
  assertEquals(magicLinkCalls[0].email, "already.registered@example.com");
  assertEquals(
    magicLinkCalls[0].redirectTo,
    "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
  );
  assertEquals(adminRpcCalls.map((c) => c.fn), [
    "find_auth_user_id_by_email",
    "create_invited_membership",
  ]);
  assertEquals(adminRpcCalls[1].args.p_user, EXISTING_USER_ID);
});

Deno.test("existing member of target org returns 409 with workspace member message and sends no link", async () => {
  const { deps, invitedCalls, magicLinkCalls } = makeDeps({
    existingUserIdByEmail: { "member@example.com": EXISTING_USER_ID },
    alreadyMemberUserIds: new Set([EXISTING_USER_ID]),
  });

  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "member@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 409);
  assertEquals(await res.json(), { error: MSG_ALREADY_MEMBER });
  assertEquals(invitedCalls.length, 0);
  assertEquals(magicLinkCalls.length, 0);
});

Deno.test("atomic failure when create_invited_membership rolls back returns generic 500 and makes zero direct table inserts", async () => {
  const { deps, fromCalls } = makeDeps({
    createMembershipRpcError: {
      message: "insert or update on table audit_logs violates foreign key constraint",
      code: "23503",
    },
  });

  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "new.rep@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(fromCalls.length, 0);
});

Deno.test("CORS echoes allowed origin with Vary: Origin and rejects disallowed origin without allow header", async () => {
  assertEquals(corsHeaders["Access-Control-Allow-Origin"], undefined);

  const customAllowed = parseAllowedOrigins("https://app.clixhora.test, http://localhost:5173/");
  assertEquals(customAllowed, ["https://app.clixhora.test", "http://localhost:5173"]);

  const { deps } = makeDeps({ allowedOrigins: customAllowed });

  // Allowed preflight
  const allowedOptions = await handleInviteEmployee(
    makeRequest(null, null, "https://app.clixhora.test", "OPTIONS"),
    deps,
  );
  assertEquals(allowedOptions.status, 204);
  assertEquals(allowedOptions.headers.get("Access-Control-Allow-Origin"), "https://app.clixhora.test");
  assertEquals(allowedOptions.headers.get("Vary"), "Origin");

  // Disallowed preflight
  const deniedOptions = await handleInviteEmployee(
    makeRequest(null, null, "https://evil.example", "OPTIONS"),
    deps,
  );
  assertEquals(deniedOptions.status, 403);
  assertEquals(deniedOptions.headers.get("Access-Control-Allow-Origin"), null);
  assertEquals(deniedOptions.headers.get("Vary"), "Origin");

  // Disallowed POST
  const deniedPost = await handleInviteEmployee(
    makeRequest(
      {
        organizationId: ORG_A,
        email: "new.rep@example.com",
        roleKey: "sales_executive",
        portalType: "employee",
      },
      "Bearer valid-jwt",
      "https://evil.example",
      "POST",
    ),
    deps,
  );
  assertEquals(deniedPost.status, 403);
  assertEquals(deniedPost.headers.get("Access-Control-Allow-Origin"), null);
  assertEquals(await deniedPost.json(), { error: MSG_UNABLE });

  const helper = buildCorsHeaders(
    new Request("http://localhost", { headers: { Origin: "http://localhost:5173" } }),
    customAllowed,
  );
  assertEquals(helper.originAllowed, true);
});
