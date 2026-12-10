import { NextRequest } from "next/server";
import type { ModuleId } from "@/lib/types";
import { readIdentity, toJsonResponse } from "@/server/http";
import { applyModuleOverride } from "@/server/phase1-store";

export async function POST(req: NextRequest) {
  const identity = readIdentity(req);
  const body = await req.json();
  return toJsonResponse(
    applyModuleOverride(identity, {
      organizationId: String(body.organizationId || ""),
      moduleId: String(body.moduleId || "") as ModuleId,
      action: body.action === "revoke" ? "revoke" : "grant",
      reason: String(body.reason || "")
    })
  );
}
