import { NextRequest } from "next/server";
import { readIdentity, toJsonResponse } from "@/server/http";
import { getBootstrapPayload } from "@/server/phase1-store";

export async function GET(req: NextRequest) {
  const identity = readIdentity(req);
  return toJsonResponse(getBootstrapPayload(identity));
}
