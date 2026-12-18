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
const CALLER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1";
const EXISTING_USER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2";
const NEW_USER_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa9";

function makeRetest2Deps(opts: {
  existingUserId?: string | null;
  existingStatus?: string | null;
  createError?: { message: string; code?: string } | null;
  otpError?: { message: string; status?: number } | null;
} = {}) {
  const inviteCalls: string[] = [];
  const deleteCalls: string[] = [];
  const otpCalls: Array<{ email: string; shouldCreateUser?: boolean; emailRedirectTo?: string }> = [];

  const adminClient: InviteAdminClient = {
    auth: {
      admin: {
        async inviteUserByEmail(email: string) {
          inviteCalls.push(email);
          return { data: { user: { id: NEW_USER_ID, email } }, error: null };
        },
        async deleteUser(userId: string) {
          deleteCalls.push(userId);
          return { data: {}, error: null };
        },
      },
    },
    from(table: string) {
      return {
        select() {
          return {
            eq(_c1: string, _v1: unknown) {
              return {
                eq(_c2: string, v2: unknown) {
                  return {
                    async maybeSingle() {
                      if (table === "roles") {
                        const key = String(v2);
                        return {
                          data: ["admin", "manager", "sales_executive", "viewer"].includes(key)
                            ? { id: `role-${key}`, key }
                            : null,
                          error: null,
                        };
                      }
                      if (table === "organization_memberships") {
                        return {
                          data: opts.existingStatus
                            ? { id: "mem-existing-1", status: opts.existingStatus }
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
    async rpc(fn: string) {
      if (fn === "find_auth_user_id_by_email") {
        return { data: opts.existingUserId ?? null, error: null };
      }
      if (fn === "create_invited_membership") {
        if (opts.createError) {
          return { data: null, error: opts.createError };
        }
        return { data: "mem-new-1", error: null };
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
            if (opts.otpError) {
              return { data: null, error: opts.otpError };
            }
            return { data: {}, error: null };
          },
        },
      };
    },
  };

  return { deps, adminClient, inviteCalls, deleteCalls, otpCalls };
}

function makePost(body: unknown) {
  return new Request("http://localhost/functions/v1/invite-employee", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer valid-jwt",
      Origin: "http://localhost:5173",
    },
    body: JSON.stringify(body),
  });
}

Deno.test("QA Retest2: Invalid roleKey returns 400 before inviteUserByEmail or signInWithOtp", async () => {
  const { deps, inviteCalls, otpCalls } = makeRetest2Deps();
  const res = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "new.nobody@example.com",
      roleKey: "does_not_exist",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 400);
  assertEquals(await res.json(), { error: MSG_UNABLE });
  assertEquals(inviteCalls.length, 0);
  assertEquals(otpCalls.length, 0);
});

Deno.test("QA Retest2: New user membership rollback deletes created user; existing user failure never deletes user", async () => {
  const newFail = makeRetest2Deps({
    existingUserId: null,
    createError: { message: "db failure", code: "23503" },
  });
  const resNew = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "brand.new@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    newFail.deps,
  );
  assertEquals(resNew.status, 500);
  assertEquals(await resNew.json(), { error: MSG_UNABLE });
  assertEquals(newFail.deleteCalls, [NEW_USER_ID]);

  const existingFail = makeRetest2Deps({
    existingUserId: EXISTING_USER_ID,
    createError: { message: "db failure", code: "23503" },
  });
  const resExisting = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "academy@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    existingFail.deps,
  );
  assertEquals(resExisting.status, 500);
  assertEquals(await resExisting.json(), { error: MSG_UNABLE });
  assertEquals(existingFail.deleteCalls.length, 0);
});

Deno.test("QA Retest2: Deactivated member returns 409, race ALREADY_WORKSPACE_MEMBER returns 409, OTP 429 returns generic 500", async () => {
  const deact = makeRetest2Deps({
    existingUserId: EXISTING_USER_ID,
    existingStatus: "deactivated",
  });
  const resDeact = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "deact@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deact.deps,
  );
  assertEquals(resDeact.status, 409);
  assertEquals(await resDeact.json(), { error: MSG_ALREADY_MEMBER });
  assertEquals(deact.otpCalls.length, 0);

  const race = makeRetest2Deps({
    existingUserId: EXISTING_USER_ID,
    createError: { message: "ALREADY_WORKSPACE_MEMBER", code: "P0001" },
  });
  const resRace = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "race@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    race.deps,
  );
  assertEquals(resRace.status, 409);
  assertEquals(await resRace.json(), { error: MSG_ALREADY_MEMBER });

  const rateLimited = makeRetest2Deps({
    existingUserId: EXISTING_USER_ID,
    existingStatus: "invited",
    otpError: { message: "For security purposes, you can only request this after 60 seconds.", status: 429 },
  });
  const resRate = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "pending@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    rateLimited.deps,
  );
  assertEquals(resRate.status, 500);
  assertEquals(await resRate.json(), { error: MSG_UNABLE });
  assertEquals(rateLimited.otpCalls[0].shouldCreateUser, false);
});

Deno.test("QA Retest2: Existing user uses signInWithOtp (never generateLink) and returns Invitation sent", async () => {
  const { deps, adminClient, inviteCalls, otpCalls } = makeRetest2Deps({
    existingUserId: EXISTING_USER_ID,
  });
  const res = await handleInviteEmployee(
    makePost({
      organizationId: ORG_REALTY,
      email: "existing@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(res.status, 201);
  assertEquals(await res.json(), {
    message: MSG_INVITATION_SENT,
    membershipId: "mem-new-1",
    organizationId: ORG_REALTY,
    roleKey: "sales_executive",
    portalType: "employee",
    status: "invited",
  });
  assertEquals(inviteCalls.length, 0);
  assertFalse("generateLink" in adminClient.auth.admin);
  assertEquals(otpCalls, [
    {
      email: "existing@example.com",
      shouldCreateUser: false,
      emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/employee/accept-invite",
    },
  ]);
});
