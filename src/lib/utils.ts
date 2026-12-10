import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ModuleId, Organization, Plan } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(num: number | null | undefined): string {
  if (num == null || Number.isNaN(num)) return "₹0";
  return "₹" + Number(num).toLocaleString("en-IN");
}

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 10) return "+91" + digits;
  if (digits.length === 11 && digits.startsWith("0")) return "+91" + digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return "+" + digits;
  return digits ? "+" + digits : "";
}

export function getEffectiveModules(org: Organization, plans: Plan[]): Set<ModuleId> {
  const plan = plans.find((p) => p.id === org.planId) || plans[0];
  const set = new Set<ModuleId>(plan.defaultModules);
  org.overrides.added.forEach((m) => set.add(m));
  org.overrides.revoked.forEach((m) => set.delete(m));
  return set;
}
