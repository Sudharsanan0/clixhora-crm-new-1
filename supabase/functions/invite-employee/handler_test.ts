import { assertEquals, assertFalse } from "jsr:@std/assert@1";
import {
  handleInviteEmployee,
  type InviteAdminClient,
  type InviteCallerClient,
  type InviteDeps,
} from "./handler.ts";

const ORG_A = "11111111-1111-4111-8111-111111111101";
const ORG_B = "11111111-1111-4111-8111-111111111102";
const CALLER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const INVITED_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9";
const ROLE_SALES_ID = "cccccccc-cccc-4ccc-8ccc-ccccccccccc1";
const MEMBERSHIP_ID = "99999999-9999-4999-8999-999999999909";

interface MockOptions {
  callerUser?: { id: string; email?: string } | null;
  callerError?: { message: string } | null;
  adminOrgs?: Set<string>;
  roles?: Array<{ id: string; organization_id: string; key: string }>;
  existingMemberships?: Array<{ id: string; organization_id: string; user_id: string; status: string }>;
}

function makeDeps(opts: MockOptions = {}) {
  const invitedCalls: Array<{ email: string; redirectTo?: string }> = [];
  const insertedMemberships: Array<Record<string, unknown>> = [];
  const insertedAudits: Array<Record<string, unknown>> = [];

  const adminOrgs = opts.adminOrgs ?? new Set([ORG_A]);
  const roles = opts.roles ?? [
    { id: ROLE_SALES_ID, organization_id: ORG_A, key: "sales_executive" },
    { id: "cccccccc-cccc-4ccc-8ccc-ccccccccccc2", organization_id: ORG_A, key: "admin" },
  ];
  const existingMemberships = opts.existingMemberships ?? [];

  const deps: InviteDeps = {
    siteUrl: "https://clixhora-crm-new-1.vercel.app/",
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
                data: { user: { id: INVITED_USER_ID, email } },
                error: null,
              };
            },
          },
        },
        from(table: string) {
          return {
            select() {
              return {
                eq(_col1: string, val1: unknown) {
                  return {
                    eq(_col2: string, val2: unknown) {
                      return {
                        async maybeSingle() {
                          if (table === "roles") {
                            const match = roles.find(
                              (r) => r.organization_id === val1 && r.key === val2,
                            );
                            return { data: match ?? null, error: null };
                          }
                          if (table === "organization_memberships") {
                            const match = existingMemberships.find(
                              (m) => m.organization_id === val1 && m.user_id === val2,
                            );
                            return { data: match ?? null, error: null };
                          }
                          return { data: null, error: null };
                        },
                      };
                    },
                  };
                },
              };
            },
            insert(values: Record<string, unknown>) {
              if (table === "organization_memberships") {
                insertedMemberships.push(values);
              } else if (table === "audit_logs") {
                insertedAudits.push(values);
              }
              return {
                select() {
                  return {
                    async single() {
                      if (table === "organization_memberships") {
                        return {
                          data: { id: MEMBERSHIP_ID, ...values },
                          error: null,
                        };
                      }
                      return { data: { id: "audit-1", ...values }, error: null };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };

  return { deps, invitedCalls, insertedMemberships, insertedAudits };
}

function makeRequest(body: unknown, authHeader: string | null = "Bearer valid-jwt") {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (authHeader !== null) {
    headers.set("Authorization", authHeader);
  }
  return new Request("http://localhost/functions/v1/invite-employee", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

Deno.test("rejects missing JWT with 401", async () => {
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
});

Deno.test("rejects invalid JWT when auth.getUser fails", async () => {
  const { deps } = makeDeps({ callerUser: null, callerError: { message: "bad jwt" } });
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
});

Deno.test("rejects non-admin caller with 403", async () => {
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
  assertEquals(invitedCalls.length, 0);
});

Deno.test("rejects admin inviting into another organization with 403", async () => {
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
  assertEquals(invitedCalls.length, 0);
});

Deno.test("rejects malformed email with 400", async () => {
  const { deps, invitedCalls } = makeDeps();
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "not-an-email",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 400);
  assertEquals(invitedCalls.length, 0);
});

Deno.test("rejects owner roleKey via invite with 400", async () => {
  const { deps, invitedCalls } = makeDeps();
  const res = await handleInviteEmployee(
    makeRequest({
      organizationId: ORG_A,
      email: "new.owner@example.com",
      roleKey: "owner",
      portalType: "admin",
    }),
    deps,
  );
  assertEquals(res.status, 400);
  assertEquals(invitedCalls.length, 0);
});

Deno.test("success path invites employee, creates invited membership, logs audit, and leaks no secrets", async () => {
  const { deps, invitedCalls, insertedMemberships, insertedAudits } = makeDeps();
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
  assertEquals(json.membershipId, MEMBERSHIP_ID);
  assertEquals(json.organizationId, ORG_A);
  assertEquals(json.userId, INVITED_USER_ID);
  assertEquals(json.email, "new.rep@example.com");
  assertEquals(json.roleKey, "sales_executive");
  assertEquals(json.portalType, "employee");
  assertEquals(json.status, "invited");
  assertFalse("serviceRoleKey" in json);
  assertFalse("token" in json);

  assertEquals(invitedCalls.length, 1);
  assertEquals(invitedCalls[0].email, "new.rep@example.com");
  assertEquals(
    invitedCalls[0].redirectTo,
    "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
  );

  assertEquals(insertedMemberships.length, 1);
  assertEquals(insertedMemberships[0].status, "invited");
  assertEquals(insertedMemberships[0].role_id, ROLE_SALES_ID);

  assertEquals(insertedAudits.length, 1);
  assertEquals(insertedAudits[0].actor_user_id, CALLER_ID);
  assertEquals(insertedAudits[0].action, "member.invited");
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
