"use client";

import React from "react";
import { AlertTriangle, Lock, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function Badge({
  children,
  variant = "neutral",
  className
}: {
  children: React.ReactNode;
  variant?: "neutral" | "primary" | "success" | "whatsapp" | "warning" | "danger" | "info" | "indigo" | "pink";
  className?: string;
}) {
  const styles: Record<string, string> = {
    neutral: "bg-[#F7F8F9] text-[#5A5B5B] border-[#E2E8F0]",
    primary: "bg-[#fce9e6] text-[#E41F07] border-[#f9c6bf]",
    success: "bg-[#e8f9e8] text-[#179f14] border-[#bceec0]",
    whatsapp: "bg-[#e8f9e8] text-[#179f14] border-[#bceec0]",
    warning: "bg-[#fef8e6] text-[#b38300] border-[#fce39c]",
    danger: "bg-[#fde9e9] text-[#d81a1a] border-[#fbc6c6]",
    info: "bg-[#eaf2fd] text-[#2972d5] border-[#c4dbfa]",
    indigo: "bg-[#EAEDF7] text-[#3538CD] border-[#d7d7f5]",
    pink: "bg-[#FDEDF8] text-[#DD2590] border-[#f8cbe7]"
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap leading-tight",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function SlaBadge({
  status,
  text
}: {
  status: "met" | "warning" | "breached";
  text: string;
}) {
  if (status === "met") return <Badge variant="success" className="tabular">SLA Met • {text}</Badge>;
  if (status === "warning") return <Badge variant="warning" className="tabular">Due • {text}</Badge>;
  return <Badge variant="danger" className="tabular">{text}</Badge>;
}

export function Button({
  children,
  variant = "secondary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "whatsapp" | "danger" | "ghost";
  size?: "xs" | "sm" | "md";
}) {
  const variants: Record<string, string> = {
    primary: "bg-[#E41F07] text-white hover:bg-[#c11a06] border-[#E41F07]",
    secondary: "bg-white text-[#1F2020] border-[#E2E8F0] hover:bg-[#F7F8F9]",
    whatsapp: "bg-[#1ABE17] text-white hover:bg-[#179f14] border-[#1ABE17]",
    danger: "bg-[#EF1E1E] text-white hover:bg-[#d81a1a] border-[#EF1E1E]",
    ghost: "bg-transparent text-[#707070] hover:bg-[#F7F8F9] border-transparent"
  };
  const sizes: Record<string, string> = {
    xs: "px-2.5 py-1 text-[11px]",
    sm: "px-3 py-1.5 text-xs",
    md: "px-3.5 py-1.5 text-[13px]"
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[5px] border font-semibold transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function SectionTitle({
  title,
  subtitle
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 h-4 w-[3px] shrink-0 rounded-full bg-[#E41F07]" />
      <div>
        <h2 className="text-[14px] font-bold text-[#1F2020] leading-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[11.5px] text-[#707070]">{subtitle}</p>}
      </div>
    </div>
  );
}

export function CrmsKpiCard({
  label,
  value,
  delta,
  deltaPositive = true,
  subtext,
  icon,
  iconBgClass
}: {
  label: string;
  value: string;
  delta: string;
  deltaPositive?: boolean;
  subtext: string;
  icon: React.ReactNode;
  iconBgClass: string;
}) {
  return (
    <div className="crms-card relative p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[12px] font-medium text-[#707070]">{label}</div>
          <div className="mt-1.5 text-[22px] font-bold tracking-tight text-[#1F2020] tabular">
            {value}
          </div>
        </div>
        <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full text-white shadow-sm", iconBgClass)}>
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11.5px]">
        <Badge variant={deltaPositive ? "success" : "danger"}>{delta}</Badge>
        <span className="text-[#707070]">{subtext}</span>
      </div>
    </div>
  );
}

export function QaStateScreen({
  mode,
  title,
  message,
  onReset,
  onPrimary,
  primaryLabel
}: {
  mode: "loading" | "empty" | "denied" | "quota";
  title?: string;
  message?: string;
  onReset?: () => void;
  onPrimary?: () => void;
  primaryLabel?: string;
}) {
  if (mode === "loading") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="crms-card p-4">
              <div className="mb-2.5 h-3 w-1/2 animate-pulse rounded bg-slate-200" />
              <div className="h-6 w-3/4 animate-pulse rounded bg-slate-200" />
            </div>
          ))}
        </div>
        <div className="crms-card space-y-2.5 p-5">
          <div className="h-4 w-1/3 animate-pulse rounded bg-slate-200" />
          <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-9 w-full animate-pulse rounded bg-slate-100" />
          <div className="h-9 w-5/6 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  const icon =
    mode === "denied" ? (
      <Lock className="h-5 w-5 text-[#E41F07]" />
    ) : mode === "quota" ? (
      <AlertTriangle className="h-5 w-5 text-[#b38300]" />
    ) : (
      <Inbox className="h-5 w-5 text-[#707070]" />
    );

  const iconBg =
    mode === "denied"
      ? "bg-[#fde9e9] border-[#fbc6c6]"
      : mode === "quota"
      ? "bg-[#fef8e6] border-[#fce39c]"
      : "bg-[#F7F8F9] border-[#E2E8F0]";

  return (
    <div className="crms-card mx-auto my-8 max-w-md px-6 py-8 text-center">
      <div className={cn("mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full border", iconBg)}>
        {icon}
      </div>
      <h3 className="text-sm font-bold text-[#1F2020]">{title}</h3>
      <p className="mt-1 text-xs text-[#707070]">{message}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {onPrimary && primaryLabel && (
          <Button size="sm" variant="primary" onClick={onPrimary}>
            {primaryLabel}
          </Button>
        )}
        {onReset && (
          <Button size="sm" variant="secondary" onClick={onReset}>
            Return to Normal View
          </Button>
        )}
      </div>
    </div>
  );
}
