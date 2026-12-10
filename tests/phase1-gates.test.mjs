import test from "node:test";
import assert from "node:assert/strict";

const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3100";

async function api(path, { method = "GET", role = "client_admin", org = "org_skyline", targetOrg, body } = {}) {
  const headers = {
    "Content-Type": "application/json",
    "x-unicrm-role": role,
    "x-unicrm-org": org,
    "x-unicrm-target-org": targetOrg || org
  };
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

test("Gate A1: Cross-tenant isolation blocks Org A from reading or mutating Org B", async () => {
  const readOther = await api("/api/v1/leads", {
    role: "client_admin",
    org: "org_skyline",
    targetOrg: "org_apex"
  });
  assert.equal(readOther.status, 403);
  assert.equal(readOther.json.error, "CROSS_TENANT_DENIED");

  // Attempt to mutate Apex EduTech lead L-2011 from Skyline Realty session
  const mutateOther = await api("/api/v1/leads/L-2011", {
    method: "PATCH",
    role: "client_admin",
    org: "org_skyline",
    body: { stage: "Won" }
  });
  assert.equal(mutateOther.status, 403);
  assert.equal(mutateOther.json.error, "CROSS_TENANT_DENIED");
});

test("Gate A2: Agency Admin can access linked child orgs but not unlinked orgs", async () => {
  const linked = await api("/api/v1/leads", {
    role: "agency_admin",
    org: "org_agency",
    targetOrg: "org_skyline"
  });
  assert.equal(linked.status, 200);
  assert.ok(Array.isArray(linked.json.data));

  // Create unlinked direct org as Super Admin
  const created = await api("/api/v1/super-admin/organizations", {
    method: "POST",
    role: "super_admin",
    org: "org_skyline",
    body: { name: "Direct Corp", type: "standard", planId: "starter", email: "direct@corp.in" }
  });
  assert.equal(created.status, 201);
  const directOrgId = created.json.data.id;

  const unlinked = await api("/api/v1/leads", {
    role: "agency_admin",
    org: "org_agency",
    targetOrg: directOrgId
  });
  assert.equal(unlinked.status, 403);
  assert.equal(unlinked.json.error, "CROSS_TENANT_DENIED");
});

test("Gate A3: Client Viewer is strictly read-only and Client Admin cannot access Super Admin endpoints", async () => {
  const viewerWrite = await api("/api/v1/leads", {
    method: "POST",
    role: "client_viewer",
    org: "org_skyline",
    body: { name: "Unauthorized Lead", phoneRaw: "9800011122" }
  });
  assert.equal(viewerWrite.status, 403);
  assert.equal(viewerWrite.json.error, "READ_ONLY_ROLE");

  const nonSuperOverride = await api("/api/v1/super-admin/modules/override", {
    method: "POST",
    role: "client_admin",
    org: "org_skyline",
    body: { organizationId: "org_skyline", moduleId: "google_ads", action: "grant", reason: "self-grant" }
  });
  assert.equal(nonSuperOverride.status, 403);
  assert.equal(nonSuperOverride.json.error, "SUPER_ADMIN_REQUIRED");
});

test("Gate C: Disabled modules block API, Super Admin overrides apply immediately, survive plan changes, and audit", async () => {
  // 1. google_ads is NOT in Skyline Realty's Growth plan -> backend blocks with 403
  const before = await api("/api/v1/modules/google_ads/check", {
    role: "client_admin",
    org: "org_skyline"
  });
  assert.equal(before.status, 403);
  assert.equal(before.json.error, "MODULE_DISABLED");

  // 2. Super Admin override requires mandatory reason
  const noReason = await api("/api/v1/super-admin/modules/override", {
    method: "POST",
    role: "super_admin",
    body: { organizationId: "org_skyline", moduleId: "google_ads", action: "grant", reason: "   " }
  });
  assert.equal(noReason.status, 400);

  // 3. Super Admin grants google_ads override with reason
  const granted = await api("/api/v1/super-admin/modules/override", {
    method: "POST",
    role: "super_admin",
    body: {
      organizationId: "org_skyline",
      moduleId: "google_ads",
      action: "grant",
      reason: "Gate C test approval"
    }
  });
  assert.equal(granted.status, 200);
  assert.ok(granted.json.data.effectiveModules.includes("google_ads"));

  // 4. Backend endpoint immediately permits access
  const after = await api("/api/v1/modules/google_ads/check", {
    role: "client_admin",
    org: "org_skyline"
  });
  assert.equal(after.status, 200);

  // 5. Switch plan to Starter (which doesn't include google_ads) -> override must SURVIVE
  const planSwitch = await api("/api/v1/billing/plan", {
    method: "POST",
    role: "client_admin",
    org: "org_skyline",
    body: { organizationId: "org_skyline", planId: "starter" }
  });
  assert.equal(planSwitch.status, 200);
  assert.ok(planSwitch.json.data.effectiveModules.includes("google_ads"));

  // 6. Audit log recorded the override with reason
  const logs = await api("/api/v1/audit-logs", {
    role: "super_admin"
  });
  assert.equal(logs.status, 200);
  assert.ok(logs.json.data.some((entry) => entry.detail.includes("Gate C test approval")));
});
