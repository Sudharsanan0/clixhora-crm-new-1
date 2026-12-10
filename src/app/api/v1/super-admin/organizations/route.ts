import { NextRequest } from "next/server";
import { readIdentity, toJsonResponse } from "@/server/http";
import { createOrganizationRecord } from "@/server/phase1-store";

export async function POST(req: NextRequest) {
  const identity = readIdentity(req);
  const body = await req.json();
  return toJsonResponse(
    createOrganizationRecord(identity, {
      name: String(body.name || ""),
      type: body.type === "agency" ? "agency" : "standard",
      planId: String(body.planId || "trial"),
      email: String(body.email || "")
    })
  );
}
