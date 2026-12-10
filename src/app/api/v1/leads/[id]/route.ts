import { NextRequest } from "next/server";
import { readIdentity, toJsonResponse } from "@/server/http";
import { updateLeadRecord } from "@/server/phase1-store";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const identity = readIdentity(req);
  const { id } = await context.params;
  const body = await req.json();
  return toJsonResponse(updateLeadRecord(identity, id, body));
}
