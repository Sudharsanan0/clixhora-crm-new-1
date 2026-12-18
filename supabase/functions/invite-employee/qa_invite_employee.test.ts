import { assertEquals, assertFalse } from "jsr:@std/assert@1";
import {
  corsHeaders,
  handleInviteEmployee,
  type InviteAdminClient,
  type InviteCallerClient,
  type InviteDeps,
} from "./handler.ts";

const ORG_REALTY = "11111111-1111-4111-8111-111111111101";
const ORG_ACADEMY = "11111111-1111-4111-8111-111111111102";
const CALLER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const EXISTING_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa8";

interface AdversarialMockOptions {
  callerUser?: { id: string; email?: string } | null;
  callerError?: { message: string } | null;
  adminOrgs?: Set<string>;
  rpcError?: { message: string } | null;
  inviteError?: { message: string; status?: number } | null;
  roleLookupError?: { message: string } | null;
  insertMembershipError?: { message: string; code?: string } | null;
  insertAuditError?: { message: string; code?: string } | null;
  existingMemberships?: Array<{ id: string; organization_id: string; user_id: string; status: string }>;
}

function makeAdversarialDeps(opts: AdversarialMockOptions = {}): {
  deps: InviteDeps;
  invitedCalls: string[];
} {
  const invitedCalls: string[] = [];
  const adminOrgs = opts.adminOrgs ?? new Set([ORG_REALTY]);
  const existingMemberships = opts.existingMemberships ?? [];

  const deps: InviteDeps = {
    siteUrl: "https://clixhora-crm-new-1.vercel.app",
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
          if (opts.rpcError) {
            return { data: null, error: opts.rpcError };
          }
          if (fn === "is_org_admin") {
            return { data: adminOrgs.has(String(args.org)), error: null };
          }
          return { data: null, error: { message: "Unexpected RPC" } };
        },
      };
    },
    createAdminClient(): InviteAdminClient {
      return {
        auth: {
          admin: {
            async inviteUserByEmail(email: string) {
              invitedCalls.push(email);
              if (opts.inviteError) {
                return { data: { user: null }, error: opts.inviteError };
              }
              return { data: { user: { id: EXISTING_USER_ID, email } }, error: null };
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
                            if (opts.roleLookupError) {
                              return { data: null, error: opts.roleLookupError };
                            }
                            if (v1 === ORG_REALTY && (v2 === "sales_executive" || v2 === "admin")) {
                              return { data: { id: "role-id-1", key: String(v2) }, error: null };
                            }
                            return { data: null, error: null };
                          }
                          if (table === "organization_memberships") {
                            const match = existingMemberships.find(
                              (m) => m.organization_id === v1 && m.user_id === v2,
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
              return {
                select() {
                  return {
                    async single() {
                      if (table === "organization_memberships" && opts.insertMembershipError) {
                        return { data: null, error: opts.insertMembershipError };
                      }
                      if (table === "audit_logs" && opts.insertAuditError) {
                        return { data: null, error: opts.insertAuditError };
                      }
                      return { data: { id: "row-1", ...values }, error: null };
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

  return { deps, invitedCalls };
}

function makeReq(body: unknown, authHeader: string | null = "Bearer test-jwt", method = "POST") {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (authHeader !== null) {
    headers.set("Authorization", authHeader);
  }
  return new Request("http://localhost/functions/v1/invite-employee", {
    method,
    headers,
    body: method === "OPTIONS" ? null : typeof body === "string" ? body : JSON.stringify(body),
  });
}

function assertNoSensitiveLeak(bodyText: string) {
  const lower = bodyText.toLowerCase();
  assertFalse(lower.includes("stack"), `Response leaked stack info: ${bodyText}`);
  assertFalse(lower.includes("select "), `Response leaked SQL: ${bodyText}`);
  assertFalse(lower.includes("insert "), `Response leaked SQL: ${bodyText}`);
  assertFalse(lower.includes("service_role"), `Response leaked service_role: ${bodyText}`);
  assertFalse(lower.includes("sb_secret"), `Response leaked sb_secret: ${bodyText}`);
  assertFalse(lower.includes("eyj"), `Response leaked JWT token: ${bodyText}`);
  assertFalse(lower.includes("unique constraint"), `Response leaked DB constraint error: ${bodyText}`);
  assertFalse(lower.includes("already been registered"), `Response leaked GoTrue internal error: ${bodyText}`);
}

Deno.test("QA: Employee of Realty calling invite-employee for Realty is refused (403)", async () => {
  const { deps, invitedCalls } = makeAdversarialDeps({ adminOrgs: new Set() });
  const res = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "colleague@realty.test",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 403);
  assertEquals(invitedCalls.length, 0);
  assertNoSensitiveLeak(await res.text());
});

Deno.test("QA: Realty admin inviting into Academy is refused (403)", async () => {
  const { deps, invitedCalls } = makeAdversarialDeps({ adminOrgs: new Set([ORG_REALTY]) });
  const res = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_ACADEMY,
      email: "intruder@academy.test",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 403);
  assertEquals(invitedCalls.length, 0);
  assertNoSensitiveLeak(await res.text());
});

Deno.test("QA: Invite with roleKey 'owner' or disallowed portalType is refused (400)", async () => {
  const { deps, invitedCalls } = makeAdversarialDeps();

  for (const badBody of [
    { organizationId: ORG_REALTY, email: "a@b.com", roleKey: "owner", portalType: "admin" },
    { organizationId: ORG_REALTY, email: "a@b.com", roleKey: "sales_executive", portalType: "super_admin" },
    { organizationId: ORG_REALTY, email: "a@b.com", roleKey: "sales_executive", portalType: "client" },
    { organizationId: ORG_REALTY, email: "a@b.com", roleKey: "sales_executive", portalType: "" },
  ]) {
    const res = await handleInviteEmployee(makeReq(badBody), deps);
    assertEquals(res.status, 400);
    assertNoSensitiveLeak(await res.text());
  }
  assertEquals(invitedCalls.length, 0);
});

Deno.test("QA: Failed Edge Function calls contain no stack trace, SQL, or internal error messages", async () => {
  const failureCases: AdversarialMockOptions[] = [
    { callerUser: null, callerError: { message: "JWT signature invalid at verify()" } },
    { rpcError: { message: "SELECT is_org_admin failed: permission denied" } },
    { roleLookupError: { message: "SELECT * FROM roles failed" } },
    { insertMembershipError: { message: "INSERT INTO organization_memberships unique constraint violation" } },
    { insertAuditError: { message: "INSERT INTO audit_logs failed" } },
    { inviteError: { message: "A user with this email address has already been registered", status: 422 } },
  ];

  for (const opts of failureCases) {
    const { deps } = makeAdversarialDeps(opts);
    const res = await handleInviteEmployee(
      makeReq({
        organizationId: ORG_REALTY,
        email: "existing@realty.test",
        roleKey: "sales_executive",
        portalType: "employee",
      }),
      deps,
    );
    const text = await res.text();
    assertNoSensitiveLeak(text);
  }
});

Deno.test("QA: CORS Access-Control-Allow-Origin is restricted (not wildcard '*')", () => {
  assertFalse(
    corsHeaders["Access-Control-Allow-Origin"] === "*",
    "CORS Access-Control-Allow-Origin must not be wildcard '*'",
  );
});
