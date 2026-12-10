"use client";

import React, { useState } from "react";
import { X, MessageCircle, Phone, Sparkles, ShieldCheck } from "lucide-react";
import type { Lead } from "@/lib/types";
import { PIPELINE_STAGES } from "@/lib/data";
import { cn, formatINR } from "@/lib/utils";
import { Badge, Button, SlaBadge } from "./ui";

export function LeadDrawer({
  lead,
  isReadOnly,
  onClose,
  onOpenWhatsApp,
  onOpenCall,
  onChangeStage,
  onRefreshAi
}: {
  lead: Lead | null;
  isReadOnly: boolean;
  onClose: () => void;
  onOpenWhatsApp: (lead: Lead) => void;
  onOpenCall: (lead: Lead) => void;
  onChangeStage: (leadId: string, stage: string) => void;
  onRefreshAi: (leadId: string) => void;
}) {
  const [tab, setTab] = useState<"overview" | "timeline" | "compliance">("overview");

  if (!lead) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-slate-900/35" onClick={onClose} />
      <aside
        aria-label="Lead Record Inspector"
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[510px] flex-col border-l border-[#E2E8F0] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] bg-[#FAFBFC] px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-[#707070]">{lead.id}</span>
              <h2 className="text-base font-bold text-[#1F2020]">{lead.name}</h2>
              {lead.duplicateFlag && <Badge variant="warning">Dup Phone</Badge>}
            </div>
            <div className="mt-1 font-mono text-xs text-[#707070]">
              {lead.phoneE164} • {lead.email}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close record inspector"
            className="crms-topbar-btn grid h-7 w-7 place-items-center"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <SlaBadge status={lead.slaStatus} text={lead.slaText} />
            <Badge variant="neutral">{lead.city}</Badge>
            <Badge variant="primary" className="tabular">{formatINR(lead.dealValue)}</Badge>
          </div>
          {!isReadOnly && (
            <div className="flex gap-1.5">
              <Button size="xs" variant="whatsapp" onClick={() => onOpenWhatsApp(lead)}>
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </Button>
              <Button size="xs" variant="primary" onClick={() => onOpenCall(lead)}>
                <Phone className="h-3.5 w-3.5" />
                Log Call
              </Button>
            </div>
          )}
        </div>

        <div className="flex border-b border-[#E2E8F0] bg-white px-5 text-xs font-semibold">
          {(
            [
              ["overview", "Record Overview"],
              ["timeline", `Activity Log (${lead.logs.length})`],
              ["compliance", "DPDP Consent"]
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "border-b-2 px-3 py-2.5 transition-colors",
                tab === id
                  ? "border-[#E41F07] text-[#E41F07]"
                  : "border-transparent text-[#707070] hover:text-[#1F2020]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-[#F7F8F9] p-5">
          {tab === "overview" && (
            <>
              <div className="crms-card overflow-hidden">
                <div className="border-b border-[#E2E8F0] px-4 py-2.5 text-xs font-bold text-[#1F2020]">
                  Lead Details &amp; Attribution
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 text-xs">
                  <div className="col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-[#707070]">Pipeline Stage</label>
                    <select
                      disabled={isReadOnly}
                      value={lead.stage}
                      onChange={(e) => onChangeStage(lead.id, e.target.value)}
                      className="w-full rounded-[5px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F2020] disabled:bg-[#F7F8F9]"
                    >
                      {PIPELINE_STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#707070]">Assigned Owner</div>
                    <div className="mt-0.5 font-semibold text-[#1F2020]">{lead.ownerName}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#707070]">Lead Source</div>
                    <div className="mt-0.5 font-semibold text-[#1F2020]">{lead.source}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#707070]">Campaign</div>
                    <div className="mt-0.5 font-semibold text-[#1F2020] break-words">{lead.campaign}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#707070]">Ad Set / Form</div>
                    <div className="mt-0.5 text-[#5A5B5B]">{lead.adSet} • {lead.formName}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#707070]">E.164 Phone</div>
                    <div className="mt-0.5 font-mono text-[#1F2020]">{lead.phoneE164}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#707070]">Raw Phone Input</div>
                    <div className="mt-0.5 font-mono text-[#707070]">{lead.phoneRaw}</div>
                  </div>
                </div>
              </div>

              <div className="crms-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F2020]">
                    <Sparkles className="h-3.5 w-3.5 text-[#E41F07]" />
                    AI Summary &amp; Next Best Action
                  </div>
                  {!isReadOnly && (
                    <Button size="xs" variant="secondary" onClick={() => onRefreshAi(lead.id)}>
                      Refresh (2 units)
                    </Button>
                  )}
                </div>
                <div className="space-y-2 p-4 text-xs text-[#5A5B5B]">
                  <div><strong>Summary:</strong> {lead.aiSummary}</div>
                  <div className="rounded-[5px] border border-[#f9c6bf] bg-[#fce9e6] px-3 py-2 font-semibold text-[#1F2020]">
                    Next Best Action: {lead.nextBestAction}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === "timeline" && (
            <div className="crms-card overflow-hidden">
              <div className="border-b border-[#E2E8F0] px-4 py-2.5 text-xs font-bold text-[#1F2020]">
                Activity Timeline
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {lead.logs
                  .slice()
                  .reverse()
                  .map((log, idx) => (
                    <div key={idx} className="px-4 py-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#1F2020]">{log.by}</span>
                        <span className="text-[11px] text-[#707070]">{log.time}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#5A5B5B]">{log.text}</div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tab === "compliance" && (
            <div className="crms-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F2020]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1ABE17]" />
                  DPDP Act 2023 Consent Record
                </div>
                <Badge variant="success">Verified</Badge>
              </div>
              <div className="space-y-2 p-4 text-xs text-[#5A5B5B]">
                <div><strong>Data Principal:</strong> {lead.name} ({lead.phoneE164})</div>
                <div><strong>Purpose:</strong> {lead.consent.purpose}</div>
                <div><strong>Privacy Notice Shown:</strong> {lead.consent.noticeShown}</div>
                <div><strong>Captured At:</strong> {lead.consent.capturedAt}</div>
                <div><strong>Hosting Region:</strong> AWS Mumbai (ap-south-1)</div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
