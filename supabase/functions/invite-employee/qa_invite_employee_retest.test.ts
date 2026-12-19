// Changed 2026-12-18 by builder per senior decision: generateLink sends no email (re-test Bug #1) / invited re-invite resends (Bug #2c)
import { assertEquals, assertFalse } from "jsr:@std/assert@1";
import {
  DEFAULT_ALLOWED_ORIGINS,
  handleInviteEmployee,
  MSG_ALREADY_MEMBER,
  MSG_INVITATION_SENT,
  MSG_UNABLE,
  type InviteAdminClient,
  type InviteAnonClient,
  type InviteCallerClient,
  type InviteDeps,
} from "./handler.ts";

const ORG_REALTY = "11111111-1111-4111-8111-111111111101";
const ORG_ACADEMY = "11111111-1111-4111-8111-111111111102";
const CALLER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const ACADEMY_USER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2";
const NEW_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9";

function makeRetestDeps(opts: {
  adminOrgs?: Set<string>;
  existingUsers?: Record<string, string>;
  memberships?: Map<string, Map<string, { id: string; status: string }>>;
} = {}) {
  const adminOrgs = opts.adminOrgs ?? new Set([ORG_REALTY]);
  const existingUsers = opts.existingUsers ?? {};
  const memberships = opts.memberships ??
    new Map<string, Map<string, { id: string; status: string }>>([
      [ORG_ACADEMY, new Map([[ACADEMY_USER_ID, { id: "acad-1", status: "active" }]])],
    ]);
  const inviteEmailCalls: string[] = [];
  const signInWithOtpCalls: Array<{
    email: string;
    shouldCreateUser?: boolean;
    emailRedirectTo?: string;
  }> = [];
  let seq = 0;

  const adminClient: InviteAdminClient = {
    auth: {
      admin: {
        async inviteUserByEmail(email: string) {
          inviteEmailCalls.push(email);
          return { data: { user: { id: NEW_USER_ID, email } }, error: null };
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
                        const key = String(v2);
                        if (["owner", "admin", "manager", "sales_executive", "viewer"].includes(key)) {
                          return { data: { id: `role-${key}`, key }, error: null };
                        }
                        return { data: null, error: null };
                      }
                      if (table === "organization_memberships") {
                        const orgMembers = memberships.get(String(v1));
                        const row = orgMembers?.get(String(v2));
                        return { data: row ? { id: row.id, status: row.status } : null, error: null };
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
      if (fn === "find_auth_user_id_by_email") {
        const key = String(args.p_email ?? "").toLowerCase();
        return { data: existingUsers[key] ?? null, error: null };
      }
      if (fn === "create_invited_membership") {
        const org = String(args.p_org ?? "");
        const user = String(args.p_user ?? "");
        const orgMembers = memberships.get(org) ?? new Map<string, { id: string; status: string }>();
        if (orgMembers.has(user)) {
          return { data: null, error: { message: "ALREADY_WORKSPACE_MEMBER", code: "P0001" } };
        }
        seq += 1;
        const id = `99999999-9999-4999-8999-00000000000${seq}`;
        orgMembers.set(user, { id, status: "invited" });
        memberships.set(org, orgMembers);
        return { data: id, error: null };
      }
      return { data: null, error: { message: "Unexpected admin RPC", code: "P0001" } };
    },
  };

  const deps: InviteDeps = {
    siteUrl: "https://clixhora-crm-new-1.vercel.app",
    allowedOrigins: DEFAULT_ALLOWED_ORIGINS,
    createCallerClient(): InviteCallerClient {
      return {
        auth: {
          async getUser() {
            return { data: { user: { id: CALLER_ID } }, error: null };
          },
        },
        async rpc(fn: string, args: Record<string, unknown>) {
          if (fn === "is_org_admin") {
            return { data: adminOrgs.has(String(args.org)), error: null };
          }
          return { data: null, error: { message: "Unexpected RPC", code: "P0001" } };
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
            return { data: {}, error: null };
          },
        },
      };
    },
  };

  return { deps, adminClient, inviteEmailCalls, signInWithOtpCalls, memberships };
}

function makeReq(
  body: unknown,
  origin: string | null = "http://localhost:5173",
  method = "POST",
) {
  const headers = new Headers({
    "Content-Type": "application/json",
    Authorization: "Bearer valid-jwt",
  });
  if (origin !== null) {
    headers.set("Origin", origin);
  }
  return new Request("http://localhost/functions/v1/invite-employee", {
    method,
    headers,
    body: method === "OPTIONS" ? null : JSON.stringify(body),
  });
}

// Changed 2026-12-18 by builder per senior decision: generateLink sends no email (re-test Bug #1) / invited re-invite resends (Bug #2c)
Deno.test("QA Retest: Existing Academy user invited into Realty sends OTP email, resends when still invited, and returns 409 when active", async () => {
  const { deps, adminClient, inviteEmailCalls, signInWithOtpCalls, memberships } = makeRetestDeps({
    existingUsers: { "academy.user@example.com": ACADEMY_USER_ID },
  });

  const first = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "academy.user@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(first.status, 201);
  assertEquals(await first.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: "99999999-9999-4999-8999-000000000001",
    organizationId: ORG_REALTY,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertEquals(inviteEmailCalls.length, 0);
  assertFalse("generateLink" in adminClient.auth.admin);
  assertEquals(signInWithOtpCalls, [
    {
      email: "academy.user@example.com",
      shouldCreateUser: false,
      emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
    },
  ]);
  assertEquals(memberships.get(ORG_REALTY)?.get(ACADEMY_USER_ID)?.status, "invited");
  assertEquals(memberships.get(ORG_ACADEMY)?.get(ACADEMY_USER_ID)?.status, "active");

  // Second attempt while status is still 'invited' -> resends OTP email and keeps 1 membership
  const second = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "academy.user@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(second.status, 201);
  assertEquals(await second.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: "99999999-9999-4999-8999-000000000001",
    organizationId: ORG_REALTY,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertEquals(signInWithOtpCalls.length, 2);
  assertEquals(memberships.get(ORG_REALTY)?.size, 1);

  // Active member in Realty -> 409 "This person already belongs to this workspace"
  memberships.get(ORG_REALTY)?.set(ACADEMY_USER_ID, {
    id: "99999999-9999-4999-8999-000000000001",
    status: "active",
  });
  const third = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "academy.user@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(third.status, 409);
  assertEquals(await third.json(), { error: MSG_ALREADY_MEMBER });
  assertEquals(signInWithOtpCalls.length, 2);
});

Deno.test("QA Retest: Unknown email vs existing email responses are indistinguishable, and bad email/non-admin/other org return identical generic errors", async () => {
  const { deps: unknownDeps } = makeRetestDeps();
  const unknownRes = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "brand.new@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    unknownDeps,
  );
  const unknownJson = await unknownRes.json();

  const { deps: existingDeps } = makeRetestDeps({
    existingUsers: { "existing.other@example.com": ACADEMY_USER_ID },
  });
  const existingRes = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "existing.other@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    existingDeps,
  );
  const existingJson = await existingRes.json();

  assertEquals(unknownRes.status, existingRes.status);
  assertEquals(Object.keys(unknownJson).sort(), Object.keys(existingJson).sort());
  assertEquals(unknownJson.message, existingJson.message);
  assertEquals(unknownJson.status, existingJson.status);

  const badEmailRes = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "bad-email",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    unknownDeps,
  );
  const { deps: nonAdminDeps } = makeRetestDeps({ adminOrgs: new Set() });
  const nonAdminRes = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "existing.other@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    nonAdminDeps,
  );
  const otherOrgRes = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_ACADEMY,
      email: "existing.other@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    unknownDeps,
  );

  assertEquals(await badEmailRes.json(), { error: MSG_UNABLE });
  assertEquals(await nonAdminRes.json(), { error: MSG_UNABLE });
  assertEquals(await otherOrgRes.json(), { error: MSG_UNABLE });
});

Deno.test("QA Retest: Origin https://evil.example gets no Access-Control-Allow-Origin header on OPTIONS or POST", async () => {
  const { deps } = makeRetestDeps();

  const preflight = await handleInviteEmployee(
    makeReq(null, "https://evil.example", "OPTIONS"),
    deps,
  );
  assertEquals(preflight.status, 403);
  assertEquals(preflight.headers.get("Access-Control-Allow-Origin"), null);
  assertEquals(preflight.headers.get("Vary"), "Origin");

  const post = await handleInviteEmployee(
    makeReq(
      {
        organizationId: ORG_REALTY,
        email: "new@example.com",
        roleKey: "sales_executive",
        portalType: "employee",
      },
      "https://evil.example",
      "POST",
    ),
    deps,
  );
  assertEquals(post.status, 403);
  assertEquals(post.headers.get("Access-Control-Allow-Origin"), null);
  assertEquals(post.headers.get("Vary"), "Origin");
});

Deno.test("QA Retest: Allowed origins echo exact Origin and Vary: Origin", async () => {
  const { deps } = makeRetestDeps();

  for (const origin of DEFAULT_ALLOWED_ORIGINS) {
    const res = await handleInviteEmployee(makeReq(null, origin, "OPTIONS"), deps);
    assertEquals(res.status, 204);
    assertEquals(res.headers.get("Access-Control-Allow-Origin"), origin);
    assertEquals(res.headers.get("Vary"), "Origin");
  }
});
