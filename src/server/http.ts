import { NextRequest, NextResponse } from "next/server";
import type { UserRole } from "@/lib/types";
import type { SessionIdentity } from "./phase1-store";

const VALID_ROLES = new Set<UserRole>([
  "super_admin",
  "agency_admin",
  "client_admin",
  "employee",
  "client_viewer"
]);

export function readIdentity(req: NextRequest): SessionIdentity {
  const roleHeader = req.headers.get("x-unicrm-role") as UserRole | null;
  const role: UserRole = roleHeader && VALID_ROLES.has(roleHeader) ? roleHeader : "client_admin";
  const sessionOrgId = req.headers.get("x-unicrm-org") || "org_skyline";
  const targetOrgId = req.headers.get("x-unicrm-target-org") || sessionOrgId;
  const userId = req.headers.get("x-unicrm-user") || `user_${role}`;
  const actorName =
    role === "super_admin"
      ? "Super Admin (Platform Ops)"
      : role === "agency_admin"
      ? "Rohan Deshmukh (Agency Admin)"
      : role === "employee"
      ? "Aarav Sharma (Sales Rep)"
      : role === "client_viewer"
      ? "Client Portal Viewer"
      : "Vikram Mehta (Client Admin)";

  return { userId, actorName, role, sessionOrgId, targetOrgId };
}

export function toJsonResponse<T>(res: {
  ok: boolean;
  status: number;
  data?: T;
  code?: string;
  message?: string;
}) {
  if (!res.ok) {
    return NextResponse.json(
      { error: res.code || "FORBIDDEN", message: res.message || "Request denied" },
      { status: res.status }
    );
  }
  return NextResponse.json({ data: res.data }, { status: res.status });
}
