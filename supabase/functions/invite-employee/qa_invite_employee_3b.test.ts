import { assertEquals } from "jsr:@std/assert@1";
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
const PENDING_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa5";
const MEMBERSHIP_ID = "99999999-9999-4999-8999-999999999905";

function make3BDeps(opts: {
  status?: string;
  roleId?: string;
  portalType?: string;
} = {}) {
  const otpCalls: Array<{ email: string; shouldCreateUser?: boolean; emailRedirectTo?: string }> = [];
  const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const membership = {
    id: MEMBERSHIP_ID,
    organization_id: ORG_REALTY,
    user_id: PENDING_USER_ID,
    status: opts.status ?? "invited",
    role_id: opts.roleId ?? "role-realty-sales_executive",
    portal_type: opts.portalType ?? "employee",
  };

  const rolesByOrg: Record<string, Record<string, string>> = {
    [ORG_REALTY]: {
      owner: "role-realty-owner",
      admin: "role-realty-admin",
      manager: "role-realty-manager",
      sales_executive: "role-realty-sales_executive",
      viewer: "role-realty-viewer",
    },
    [ORG_ACADEMY]: {
      owner: "role-acad-owner",
      admin: "role-acad-admin",
      academy_only_custom: "role-acad-custom",
    },
  };

  const adminClient: InviteAdminClient = {
    auth: {
      admin: {
        async inviteUserByEmail() {
          throw new Error("Should not inviteUserByEmail for existing user");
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
                        const roleId = rolesByOrg[String(v1)]?.[String(v2)];
                        return {
                          data: roleId ? { id: roleId, key: String(v2) } : null,
                          error: null,
                        };
                      }
                      if (table === "organization_memberships") {
                        return {
                          data: {
                            id: membership.id,
                            status: membership.status,
                            role_id: membership.role_id,
                            portal_type: membership.portal_type,
                          },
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
      rpcCalls.push({ fn, args });
      if (fn === "find_auth_user_id_by_email") {
        return { data: PENDING_USER_ID, error: null };
      }
      if (fn === "update_invited_membership_role") {
        const key = String(args.p_role_key ?? "");
        const roleId = rolesByOrg[String(args.p_org ?? "")]?.[key];
        if (!roleId) {
          return { data: null, error: { message: "Role not found in target organization", code: "P0001" } };
        }
        membership.role_id = roleId;
        membership.portal_type = String(args.p_portal_type ?? "");
        return { data: membership.id, error: null };
      }
      return { data: null, error: { message: "Unexpected RPC", code: "P0001" } };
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
        async rpc() {
          return { data: true, error: null };
        },
      };
    },
    createAdminClient: () => adminClient,
    createAnonClient(): InviteAnonClient {
      return {
        auth: {
          async signInWithOtp(params) {
            otpCalls.push({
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

  return { deps, otpCalls, rpcCalls, membership };
}

function makeReq(body: unknown, origin = "http://localhost:5173", method = "POST") {
  return new Request("http://localhost/functions/v1/invite-employee", {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer valid-jwt",
      Origin: origin,
    },
    body: method === "OPTIONS" ? null : JSON.stringify(body),
  });
}

Deno.test("QA 3B: Re-invite of an invited member with a role from another org is rejected (400) and nothing changes", async () => {
  const { deps, otpCalls, rpcCalls, membership } = make3BDeps();

  const res = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "pending@realty.test",
      roleKey: "academy_only_custom",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 400);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(otpCalls.length, 0);
  assertEquals(rpcCalls.length, 0);
  assertEquals(membership.role_id, "role-realty-sales_executive");
  assertEquals(membership.portal_type, "employee");
});

Deno.test("QA 3B: Re-invite of an invited member with owner role or role/portal mismatch is rejected (400) and nothing changes", async () => {
  const { deps, otpCalls, rpcCalls, membership } = make3BDeps();

  for (const bad of [
    { roleKey: "owner", portalType: "admin" },
    { roleKey: "admin", portalType: "employee" },
    { roleKey: "manager", portalType: "admin" },
  ]) {
    const res = await handleInviteEmployee(
      makeReq({
        organizationId: ORG_REALTY,
        email: "pending@realty.test",
        ...bad,
      }),
      deps,
    );
    assertEquals(res.status, 400);
    assertEquals(await res.json(), { error: MSG_UNABLE });
  }
  assertEquals(otpCalls.length, 0);
  assertEquals(rpcCalls.length, 0);
  assertEquals(membership.role_id, "role-realty-sales_executive");
});

Deno.test("QA 3B: Re-invite of an invited member with new valid role updates role/portal atomically and redirects cleanly", async () => {
  const { deps, otpCalls, rpcCalls, membership } = make3BDeps();

  const res = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "pending@realty.test",
      roleKey: "admin",
      portalType: "admin",
    }),
    deps,
  );
  assertEquals(res.status, 201);
  assertEquals(await res.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: MEMBERSHIP_ID,
    organizationId: ORG_REALTY,
    roleKey: "admin",
    portalType: "admin",
    status: "invited",
  });
  assertEquals(rpcCalls.map((c) => c.fn), [
    "find_auth_user_id_by_email",
    "update_invited_membership_role",
  ]);
  assertEquals(membership.role_id, "role-realty-admin");
  assertEquals(membership.portal_type, "admin");
  assertEquals(otpCalls, [
    {
      email: "pending@realty.test",
      shouldCreateUser: false,
      emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/organization/accept-invite",
    },
  ]);
});

Deno.test("QA 3B: Active member returns 409 and evil CORS origin is still blocked", async () => {
  const { deps, otpCalls } = make3BDeps({ status: "active" });

  const activeRes = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "active@realty.test",
      roleKey: "manager",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(activeRes.status, 409);
  assertEquals(await activeRes.json(), { error: MSG_ALREADY_MEMBER });
  assertEquals(otpCalls.length, 0);

  const corsRes = await handleInviteEmployee(
    makeReq(null, "https://evil.example", "OPTIONS"),
    deps,
  );
  assertEquals(corsRes.status, 403);
  assertEquals(corsRes.headers.get("Access-Control-Allow-Origin"), null);
  assertEquals(corsRes.headers.get("Vary"), "Origin");
});
