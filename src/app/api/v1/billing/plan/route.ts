import { NextRequest } from "next/server";
import { readIdentity, toJsonResponse } from "@/server/http";
import { switchOrganizationPlan } from "@/server/phase1-store";

export async function POST(req: NextRequest) {
  const identity = readIdentity(req);
  const body = await req.json();
  return toJsonResponse(
    switchOrganizationPlan(identity, {
      organizationId: String(body.organizationId || identity.sessionOrgId),
      planId: String(body.planId || "")
    })
  );
}
