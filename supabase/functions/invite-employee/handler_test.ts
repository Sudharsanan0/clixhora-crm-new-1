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
  type InviteAnonClient,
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
  orgRoles?: Record<string, string[]>;
  existingUserIdByEmail?: Record<string, string>;
  existingMemberships?: Array<{
    id: string;
    organization_id: string;
    user_id: string;
    status: string;
    role_id?: string;
    portal_type?: string;
  }>;
  createMembershipRpcError?: { message: string; code?: string } | null;
  updateMembershipRpcError?: { message: string; code?: string } | null;
  otpError?: { message: string; status?: number } | null;
  allowedOrigins?: string[];
}

function makeDeps(opts: MockOptions = {}) {
  const invitedCalls: Array<{ email: string; redirectTo?: string }> = [];
  const deleteUserCalls: string[] = [];
  const signInWithOtpCalls: Array<{
    email: string;
    shouldCreateUser?: boolean;
    emailRedirectTo?: string;
  }> = [];
  const adminRpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const memberships = [...(opts.existingMemberships ?? [])];

  const adminOrgs = opts.adminOrgs ?? new Set([ORG_A]);
  const orgRoles = opts.orgRoles ?? {
    [ORG_A]: ["owner", "admin", "manager", "sales_executive", "viewer"],
    [ORG_B]: ["owner", "admin", "manager", "sales_executive", "viewer"],
  };
  const existingUsers = opts.existingUserIdByEmail ?? {};

  const adminClient: InviteAdminClient = {
    auth: {
      admin: {
        async inviteUserByEmail(email: string, options?: { redirectTo?: string }) {
          invitedCalls.push({ email, redirectTo: options?.redirectTo });
          return {
            data: { user: { id: NEW_USER_ID, email } },
            error: null,
          };
        },
        async deleteUser(userId: string) {
          deleteUserCalls.push(userId);
          return { data: { user: null }, error: null };
        },
      },
    },
    from(table: string) {
      return {
        select() {
          return {
            eq(_c1: string, v1: unknown) {
              return {
                eq(_c2: string, v2: unknown) {
                  return {
                    async maybeSingle() {
                      if (table === "roles") {
                        const roles = orgRoles[String(v1)] ?? [];
                        const key = String(v2);
                        return {
                          data: roles.includes(key) ? { id: `role-${key}`, key } : null,
                          error: null,
                        };
                      }
                      if (table === "organization_memberships") {
                        const match = memberships.find(
                          (m) => m.organization_id === v1 && m.user_id === v2,
                        );
                        return {
                          data: match
                            ? {
                                id: match.id,
                                status: match.status,
                                role_id: match.role_id ?? "role-sales_executive",
                                portal_type: match.portal_type ?? "employee",
                              }
                            : null,
                          error: null,
                        };
                      }
                      return { data: null, error: null };
                    },
                  };
                },
              };
            },
          };
        },
      };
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
        const org = String(args.p_org ?? "");
        const targetUserId = String(args.p_user ?? "");
        const existing = memberships.find(
          (m) => m.organization_id === org && m.user_id === targetUserId,
        );
        if (existing) {
          return {
            data: null,
            error: { message: "ALREADY_WORKSPACE_MEMBER", code: "P0001" },
          };
        }
        memberships.push({
          id: MEMBERSHIP_ID,
          organization_id: org,
          user_id: targetUserId,
          status: "invited",
          role_id: `role-${String(args.p_role_key ?? "sales_executive")}`,
          portal_type: String(args.p_portal_type ?? "employee"),
        });
        return { data: MEMBERSHIP_ID, error: null };
      }
      if (fn === "update_invited_membership_role") {
        if (opts.updateMembershipRpcError) {
          return { data: null, error: opts.updateMembershipRpcError };
        }
        const org = String(args.p_org ?? "");
        const targetUserId = String(args.p_user ?? "");
        const match = memberships.find(
          (m) => m.organization_id === org && m.user_id === targetUserId,
        );
        if (!match || match.status !== "invited") {
          return {
            data: null,
            error: { message: "ALREADY_WORKSPACE_MEMBER", code: "P0001" },
          };
        }
        match.role_id = `role-${String(args.p_role_key ?? "")}`;
        match.portal_type = String(args.p_portal_type ?? "");
        return { data: match.id, error: null };
      }
      return { data: null, error: { message: "Unexpected admin RPC", code: "P0001" } };
    },
  };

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
      return adminClient;
    },
    createAnonClient(): InviteAnonClient {
      return {
        auth: {
          async signInWithOtp(params) {
            signInWithOtpCalls.push({
              email: params.email,
              shouldCreateUser: params.options?.shouldCreateUser,
              emailRedirectTo: params.options?.emailRedirectTo,
            });
            if (opts.otpError) {
              return { data: null, error: opts.otpError };
            }
            return { data: {}, error: null };
          },
        },
      };
    },
  };

  return {
    deps,
    adminClient,
    invitedCalls,
    deleteUserCalls,
    signInWithOtpCalls,
    adminRpcCalls,
    memberships,
  };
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

Deno.test("rejects invalid roleKey missing in public.roles with 400 and inviteUserByEmail NOT called", async () => {
  const { deps, invitedCalls, signInWithOtpCalls, adminRpcCalls } = makeDeps();
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "brand.new@example.com",
      roleKey: "nonexistent_role",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 400);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(invitedCalls.length, 0);
  assertEquals(signInWithOtpCalls.length, 0);
  assertEquals(adminRpcCalls.length, 0);
});

Deno.test("new user success path uses inviteUserByEmail and atomic create_invited_membership RPC", async () => {
  const { deps, invitedCalls, signInWithOtpCalls, adminRpcCalls } = makeDeps();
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
  assertEquals(signInWithOtpCalls.length, 0);
  assertEquals(adminRpcCalls.map((c) => c.fn), [
    "find_auth_user_id_by_email",
    "create_invited_membership",
  ]);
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

Deno.test("existing user calls signInWithOtp with shouldCreateUser:false and right redirect, generateLink never called", async () => {
  const { deps, adminClient, invitedCalls, signInWithOtpCalls, adminRpcCalls } = makeDeps({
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
  assertEquals(await res.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: MEMBERSHIP_ID,
    organizationId: ORG_A,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertEquals(invitedCalls.length, 0);
  assertFalse("generateLink" in adminClient.auth.admin);
  assertEquals(signInWithOtpCalls, [
    {
      email: "already.registered@example.com",
      shouldCreateUser: false,
      emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
    },
  ]);
  assertEquals(adminRpcCalls.map((c) => c.fn), [
    "find_auth_user_id_by_email",
    "create_invited_membership",
  ]);
  assertEquals(adminRpcCalls[1].args.p_user, EXISTING_USER_ID);
});

Deno.test("OTP error (including 429 rate limit) returns generic message without leaking GoTrue text", async () => {
  const { deps } = makeDeps({
    existingUserIdByEmail: { "already.registered@example.com": EXISTING_USER_ID },
    otpError: { message: "For security purposes, you can only request this after 60 seconds.", status: 429 },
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
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: MSG_UNABLE });
});

Deno.test("re-invite of an 'invited' member with a NEW role updates role_id/portal_type via RPC and sends OTP to new redirect", async () => {
  const { deps, signInWithOtpCalls, adminRpcCalls, memberships } = makeDeps({
    existingUserIdByEmail: { "pending@example.com": EXISTING_USER_ID },
    existingMemberships: [
      {
        id: MEMBERSHIP_ID,
        organization_id: ORG_A,
        user_id: EXISTING_USER_ID,
        status: "invited",
        role_id: "role-sales_executive",
        portal_type: "employee",
      },
    ],
  });

  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "pending@example.com",
      roleKey: "admin",
      portalType: "admin",
    }),
    deps,
  );
  assertEquals(res.status, 201);
  assertEquals(await res.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: MEMBERSHIP_ID,
    organizationId: ORG_A,
    roleKey: "admin",
    portalType: "admin",
    status: "invited",
  });
  assertEquals(adminRpcCalls.map((c) => c.fn), [
    "find_auth_user_id_by_email",
    "update_invited_membership_role",
  ]);
  assertEquals(adminRpcCalls[1].args, {
    p_org: ORG_A,
    p_user: EXISTING_USER_ID,
    p_role_key: "admin",
    p_portal_type: "admin",
    p_updated_by: CALLER_ID,
  });
  assertEquals(memberships[0].role_id, "role-admin");
  assertEquals(memberships[0].portal_type, "admin");
  assertEquals(signInWithOtpCalls, [
    {
      email: "pending@example.com",
      shouldCreateUser: false,
      emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/organization/accept-invite",
    },
  ]);
});

Deno.test("re-invite with a new role returns generic 500 and skips OTP if update_invited_membership_role fails", async () => {
  const { deps, signInWithOtpCalls } = makeDeps({
    existingUserIdByEmail: { "pending@example.com": EXISTING_USER_ID },
    existingMemberships: [
      {
        id: MEMBERSHIP_ID,
        organization_id: ORG_A,
        user_id: EXISTING_USER_ID,
        status: "invited",
        role_id: "role-sales_executive",
        portal_type: "employee",
      },
    ],
    updateMembershipRpcError: { message: "audit FK failed", code: "23503" },
  });

  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "pending@example.com",
      roleKey: "manager",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(signInWithOtpCalls.length, 0);
});

Deno.test("re-invite of an 'invited' member resends signInWithOtp, returns Invitation sent, and keeps one membership", async () => {
  const { deps, signInWithOtpCalls, adminRpcCalls, memberships } = makeDeps({
    existingUserIdByEmail: { "pending@example.com": EXISTING_USER_ID },
    existingMemberships: [
      {
        id: MEMBERSHIP_ID,
        organization_id: ORG_A,
        user_id: EXISTING_USER_ID,
        status: "invited",
      },
    ],
  });

  const res = await handleInviteEmployee(
    makeReqWithDefaults("pending@example.com"),
    deps,
  );
  assertEquals(res.status, 201);
  assertEquals(await res.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: MEMBERSHIP_ID,
    organizationId: ORG_A,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertEquals(signInWithOtpCalls, [
    {
      email: "pending@example.com",
      shouldCreateUser: false,
      emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
    },
  ]);
  assertEquals(adminRpcCalls.map((c) => c.fn), ["find_auth_user_id_by_email"]);
  assertEquals(memberships.length, 1);
});

Deno.test("active member of target org returns 409 with workspace member message and sends no link", async () => {
  const { deps, invitedCalls, signInWithOtpCalls } = makeDeps({
    existingUserIdByEmail: { "member@example.com": EXISTING_USER_ID },
    existingMemberships: [
      {
        id: MEMBERSHIP_ID,
        organization_id: ORG_A,
        user_id: EXISTING_USER_ID,
        status: "active",
      },
    ],
  });

  const res = await handleInviteEmployee(
    makeReqWithDefaults("member@example.com"),
    deps,
  );
  assertEquals(res.status, 409);
  assertEquals(await res.json(), { error: MSG_ALREADY_MEMBER });
  assertEquals(invitedCalls.length, 0);
  assertEquals(signInWithOtpCalls.length, 0);
});

Deno.test("membership failure after NEW user is created calls deleteUser and returns generic 500", async () => {
  const { deps, invitedCalls, deleteUserCalls } = makeDeps({
    createMembershipRpcError: {
      message: "insert or update on table audit_logs violates foreign key constraint",
      code: "23503",
    },
  });

  const res = await handleInviteEmployee(
    makeReqWithDefaults("new.rep@example.com"),
    deps,
  );
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(invitedCalls.length, 1);
  assertEquals(deleteUserCalls, [NEW_USER_ID]);
});

Deno.test("membership failure for an EXISTING user does NOT call deleteUser", async () => {
  const { deps, deleteUserCalls, signInWithOtpCalls } = makeDeps({
    existingUserIdByEmail: { "existing@example.com": EXISTING_USER_ID },
    createMembershipRpcError: {
      message: "insert or update on table audit_logs violates foreign key constraint",
      code: "23503",
    },
  });

  const res = await handleInviteEmployee(
    makeReqWithDefaults("existing@example.com"),
    deps,
  );
  assertEquals(res.status, 500);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(deleteUserCalls.length, 0);
  assertEquals(signInWithOtpCalls.length, 0);
});

Deno.test("CORS echoes allowed origin with Vary: Origin and rejects disallowed origin without allow header", async () => {
  assertEquals(corsHeaders["Access-Control-Allow-Origin"], undefined);

  const customAllowed = parseAllowedOrigins("https://app.clixhora.test, http://localhost:5173/");
  assertEquals(customAllowed, ["https://app.clixhora.test", "http://localhost:5173"]);

  const { deps } = makeDeps({ allowedOrigins: customAllowed });

  const allowedOptions = await handleInviteEmployee(
    makeRequest(null, null, "https://app.clixhora.test", "OPTIONS"),
    deps,
  );
  assertEquals(allowedOptions.status, 204);
  assertEquals(allowedOptions.headers.get("Access-Control-Allow-Origin"), "https://app.clixhora.test");
  assertEquals(allowedOptions.headers.get("Vary"), "Origin");

  const deniedOptions = await handleInviteEmployee(
    makeRequest(null, null, "https://evil.example", "OPTIONS"),
    deps,
  );
  assertEquals(deniedOptions.status, 403);
  assertEquals(deniedOptions.headers.get("Access-Control-Allow-Origin"), null);
  assertEquals(deniedOptions.headers.get("Vary"), "Origin");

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

function makeReqWithDefaults(email: string) {
  return makeRequest({
    organizationId: ORG_A,
    email,
    roleKey: "sales_executive",
    portalType: "employee",
  });
}
