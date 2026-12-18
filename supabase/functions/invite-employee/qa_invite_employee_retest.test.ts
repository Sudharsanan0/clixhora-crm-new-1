import { assertEquals } from "jsr:@std/assert@1";
import {
  DEFAULT_ALLOWED_ORIGINS,
  handleInviteEmployee,
  MSG_ALREADY_MEMBER,
  MSG_INVITATION_SENT,
  MSG_UNABLE,
  type InviteAdminClient,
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
  memberships?: Map<string, Set<string>>;
} = {}) {
  const adminOrgs = opts.adminOrgs ?? new Set([ORG_REALTY]);
  const existingUsers = opts.existingUsers ?? {};
  const memberships = opts.memberships ?? new Map<string, Set<string>>([[ORG_ACADEMY, new Set([ACADEMY_USER_ID])]]);
  const inviteEmailCalls: string[] = [];
  const generateLinkCalls: string[] = [];
  let seq = 0;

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
      return {
        auth: {
          admin: {
            async inviteUserByEmail(email: string) {
              inviteEmailCalls.push(email);
              return { data: { user: { id: NEW_USER_ID, email } }, error: null };
            },
            async generateLink(params) {
              generateLinkCalls.push(params.email);
              return { data: { properties: { action_link: "https://example.invalid" } }, error: null };
            },
          },
        },
        async rpc(fn: string, args: Record<string, unknown>) {
          if (fn === "find_auth_user_id_by_email") {
            const key = String(args.p_email ?? "").toLowerCase();
            return { data: existingUsers[key] ?? null, error: null };
          }
          if (fn === "create_invited_membership") {
            const org = String(args.p_org ?? "");
            const user = String(args.p_user ?? "");
            const orgMembers = memberships.get(org) ?? new Set<string>();
            if (orgMembers.has(user)) {
              return { data: null, error: { message: "ALREADY_WORKSPACE_MEMBER", code: "P0001" } };
            }
            orgMembers.add(user);
            memberships.set(org, orgMembers);
            seq += 1;
            return { data: `99999999-9999-4999-8999-00000000000${seq}`, error: null };
          }
          return { data: null, error: { message: "Unexpected admin RPC", code: "P0001" } };
        },
      };
    },
  };

  return { deps, inviteEmailCalls, generateLinkCalls, memberships };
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

Deno.test("QA Retest: Existing Academy user invited into Realty creates Realty invite only, and second invite returns already belongs", async () => {
  const { deps, inviteEmailCalls, generateLinkCalls, memberships } = makeRetestDeps({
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
  assertEquals(generateLinkCalls, ["academy.user@example.com"]);
  assertEquals(memberships.get(ORG_REALTY)?.has(ACADEMY_USER_ID), true);
  assertEquals(memberships.get(ORG_ACADEMY)?.has(ACADEMY_USER_ID), true);

  // Second attempt for same email -> 409 "This person already belongs to this workspace"
  const second = await handleInviteEmployee(
    makeReq({
      organizationId: ORG_REALTY,
      email: "academy.user@example.com",
      roleKey: "sales_executive",
      portalType: "employee",
    }),
    deps,
  );
  assertEquals(second.status, 409);
  assertEquals(await second.json(), { error: MSG_ALREADY_MEMBER });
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
