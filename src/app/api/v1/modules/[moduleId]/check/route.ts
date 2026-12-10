import { NextRequest } from "next/server";
import type { ModuleId } from "@/lib/types";
import { readIdentity, toJsonResponse } from "@/server/http";
import { resolveAccess } from "@/server/phase1-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ moduleId: string }> }
) {
  const identity = readIdentity(req);
  const { moduleId } = await context.params;
  const check = resolveAccess(identity, {
    requiredModule: moduleId as ModuleId,
    requiredPermission: "reports:view"
  });
  if (!check.ok) return toJsonResponse(check);
  return toJsonResponse({
    ok: true,
    status: 200,
    data: { moduleId, organizationId: check.org.id, enabled: true }
  });
}
