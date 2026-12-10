import { NextRequest } from "next/server";
import { readIdentity, toJsonResponse } from "@/server/http";
import { createLeadRecord, getBootstrapPayload, resolveAccess } from "@/server/phase1-store";

export async function GET(req: NextRequest) {
  const identity = readIdentity(req);
  const check = resolveAccess(identity, {
    requiredModule: "core_crm",
    requiredPermission: "leads:view"
  });
  if (!check.ok) return toJsonResponse(check);

  const boot = getBootstrapPayload(identity);
  if (!boot.ok) return toJsonResponse(boot);
  return toJsonResponse({ ok: true, status: 200, data: boot.data.leads });
}

export async function POST(req: NextRequest) {
  const identity = readIdentity(req);
  const body = await req.json();
  return toJsonResponse(
    createLeadRecord(identity, {
      name: String(body.name || ""),
      phoneRaw: String(body.phoneRaw || ""),
      city: body.city ? String(body.city) : undefined,
      dealValue: body.dealValue != null ? Number(body.dealValue) : undefined,
      campaign: body.campaign ? String(body.campaign) : undefined
    })
  );
}
