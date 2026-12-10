"use client";

import React, { useMemo, useState } from "react";
import { X } from "lucide-react";
import type { Lead, ModuleDefinition, Organization } from "@/lib/types";
import { PLANS, WHATSAPP_TEMPLATES } from "@/lib/data";
import { normalizeIndianPhone } from "@/lib/utils";
import { Button } from "./ui";

export function ModalShell({
  title,
  onClose,
  children
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[90vh] w-full max-w-[500px] overflow-y-auto rounded-[5px] border border-[#E2E8F0] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#FAFBFC] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-[3px] rounded-full bg-[#E41F07]" />
            <h2 className="text-[13px] font-bold text-[#1F2020]">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="crms-topbar-btn grid h-7 w-7 place-items-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function NewLeadModal({
  org,
  existingLeads,
  onClose,
  onCreate
}: {
  org: Organization;
  existingLeads: Lead[];
  onClose: () => void;
  onCreate: (data: {
    name: string;
    phoneRaw: string;
    phoneE164: string;
    city: string;
    dealValue: number;
    campaign: string;
    duplicateFlag: boolean;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [dealValue, setDealValue] = useState("1800000");
  const [campaign, setCampaign] = useState("Manual / Walk-in Enquiry");

  const phoneNorm = useMemo(() => normalizeIndianPhone(phone), [phone]);
  const dupMatch = useMemo(
    () =>
      phoneNorm
        ? existingLeads.find((l) => l.orgId === org.id && l.phoneE164 === phoneNorm)
        : undefined,
    [existingLeads, org.id, phoneNorm]
  );

  return (
    <ModalShell title="Add New Lead" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !phoneNorm) return;
          onCreate({
            name: name.trim(),
            phoneRaw: phone.trim(),
            phoneE164: phoneNorm,
            city: city.trim() || "Mumbai",
            dealValue: Number(dealValue || 0),
            campaign: campaign.trim() || "Direct",
            duplicateFlag: Boolean(dupMatch)
          });
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Full Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rohan Kulkarni"
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">
            Mobile Number (E.164 Normalized) *
          </label>
          <input
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 98204 51290 or +919820451290"
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
          <p
            className={`mt-1 text-[11px] ${
              dupMatch
                ? "text-[#b38300]"
                : phoneNorm
                ? "text-[#179f14]"
                : "text-[#707070]"
            }`}
          >
            {!phoneNorm
              ? "Normalized E.164 de-duplication check runs automatically."
              : dupMatch
              ? `Duplicate detected: Matches ${dupMatch.name} (${phoneNorm}).`
              : `Normalized E.164: ${phoneNorm} (Unique)`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#454646]">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#454646]">Deal Value (₹)</label>
            <input
              type="number"
              value={dealValue}
              onChange={(e) => setDealValue(e.target.value)}
              className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Campaign Source</label>
          <input
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-[#454646]">
          <input type="checkbox" defaultChecked required className="accent-[#E41F07]" />
          <span>DPDP Consent captured (Privacy Notice shown &amp; logged)</span>
        </label>
        <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary">Create &amp; Auto-Assign</Button>
        </div>
      </form>
    </ModalShell>
  );
}

export function WhatsAppModal({
  lead,
  org,
  onClose,
  onLogSent
}: {
  lead: Lead;
  org: Organization;
  onClose: () => void;
  onLogSent: (leadId: string, msg: string) => void;
}) {
  const interpolate = (body: string) =>
    body
      .replace(/\{\{name\}\}/g, lead.name.split(" ")[0])
      .replace(/\{\{campaign\}\}/g, lead.campaign)
      .replace(/\{\{owner\}\}/g, lead.ownerName)
      .replace(/\{\{org\}\}/g, org.name);

  const [tplId, setTplId] = useState(WHATSAPP_TEMPLATES[0].id);
  const [message, setMessage] = useState(() => interpolate(WHATSAPP_TEMPLATES[0].body));

  const waHref = `https://wa.me/${lead.phoneE164.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

  return (
    <ModalShell title={`WhatsApp Outreach — ${lead.name}`} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Message Template</label>
          <select
            value={tplId}
            onChange={(e) => {
              const id = e.target.value;
              setTplId(id);
              const tpl = WHATSAPP_TEMPLATES.find((t) => t.id === id);
              if (tpl) setMessage(interpolate(tpl.body));
            }}
            className="w-full rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
          >
            {WHATSAPP_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">
            Message Body ({lead.phoneE164})
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <p className="text-[11px] text-[#707070]">
          Logs outreach to lead timeline and marks Speed-to-Lead SLA as Met.
        </p>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#E2E8F0] pt-3">
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F2020] hover:bg-[#F7F8F9]"
          >
            Open wa.me
          </a>
          <Button size="sm" variant="whatsapp" onClick={() => onLogSent(lead.id, message)}>
            Log Outreach &amp; Close SLA
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}

export function CallLogModal({
  lead,
  onClose,
  onSave
}: {
  lead: Lead;
  onClose: () => void;
  onSave: (leadId: string, outcome: string, duration: string, notes: string) => void;
}) {
  const [outcome, setOutcome] = useState("Connected");
  const [duration, setDuration] = useState("3m 20s");
  const [notes, setNotes] = useState("");

  return (
    <ModalShell title={`Log Call Outcome — ${lead.name}`} onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(lead.id, outcome, duration, notes || "Logged via call log.");
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#454646]">Outcome</label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="Connected">Connected</option>
              <option value="No Answer">No Answer</option>
              <option value="Busy / Callback">Busy / Callback Requested</option>
              <option value="Wrong Number">Wrong Number</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#454646]">Duration</label>
            <input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Call Notes</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key requirement, budget, or scheduled callback..."
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary">Save Call Log</Button>
        </div>
      </form>
    </ModalShell>
  );
}

export function OverrideModal({
  org,
  mod,
  action,
  onClose,
  onConfirm
}: {
  org: Organization;
  mod: ModuleDefinition;
  action: "grant" | "revoke";
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <ModalShell
      title={action === "grant" ? "Grant Module Override" : "Revoke Module Access"}
      onClose={onClose}
    >
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!reason.trim()) return;
          onConfirm(reason.trim());
        }}
      >
        <div className="space-y-1 rounded-[5px] border border-[#E2E8F0] bg-[#F7F8F9] p-3 text-xs text-[#454646]">
          <div><strong>Organization:</strong> {org.name}</div>
          <div><strong>Module:</strong> {mod.name} ({mod.version})</div>
          <div><strong>Policy Effect:</strong> Applies immediately on backend API and tenant navigation.</div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Mandatory Audit Reason *</label>
          <textarea
            required
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Design partner beta access approved"
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant={action === "grant" ? "primary" : "danger"}>
            {action === "grant" ? "Confirm Grant & Audit" : "Confirm Revoke & Audit"}
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}

export function NewOrgModal({
  onClose,
  onCreate
}: {
  onClose: () => void;
  onCreate: (data: { name: string; type: "standard" | "agency"; planId: string; email: string }) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<"standard" | "agency">("standard");
  const [planId, setPlanId] = useState("trial");
  const [email, setEmail] = useState("");

  return (
    <ModalShell title="Create Organization" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim() || !email.trim()) return;
          onCreate({ name: name.trim(), type, planId, email: email.trim() });
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Organization Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Zenith Motors"
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#454646]">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "standard" | "agency")}
              className="w-full rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="standard">Standard Client</option>
              <option value="agency">Agency (Parent)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#454646]">Plan</label>
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="w-full rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
            >
              {PLANS.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.price})</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#454646]">Owner Email *</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@company.in"
            className="w-full rounded-[5px] border border-[#E2E8F0] px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary">Provision Workspace</Button>
        </div>
      </form>
    </ModalShell>
  );
}
