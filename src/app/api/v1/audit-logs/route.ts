import { NextRequest } from "next/server";
import { readIdentity, toJsonResponse } from "@/server/http";
import { listAuditLogs } from "@/server/phase1-store";

export async function GET(req: NextRequest) {
  const identity = readIdentity(req);
  return toJsonResponse(listAuditLogs(identity));
}
