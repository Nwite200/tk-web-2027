import { useState } from "react";
import { Check, Copy, CaretDown, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { CURRENCIES, useCurrency } from "../../lib/currency";
import type { Currency } from "../../lib/types";
import { cn } from "../../lib/utils";
import type { ServiceFAQ } from "../../data/services";

export function CurrencyToggle({ size = "md", className }: { size?: "sm" | "md"; className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div className={cn("inline-flex items-center rounded-full border border-white/10 bg-ink-950/60 p-1", className)} role="group" aria-label="Display currency">
      {CURRENCIES.map((item) => (
        <button
          key={item.code}
          type="button"
          onClick={() => setCurrency(item.code)}
          aria-pressed={currency === item.code}
          className={cn(
            "rounded-full font-medium transition-all",
            size === "sm" ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs",
            currency === item.code
              ? "bg-gradient-to-b from-white/15 to-white/[0.06] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]"
              : "text-mist-500 hover:text-mist-200",
          )}
          title={item.note}
        >
          {item.code}
        </button>
      ))}
    </div>
  );
}

export function PriceDisplay({ value, suffix }: { value: string; suffix?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-1">
      <span className="font-medium tracking-tight text-mist-50">{value}</span>
      {suffix && <span className="text-[11px] text-mist-500">{suffix}</span>}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const styles: Record<string, string> = {
    new: "border-electric-400/30 bg-electric-500/10 text-electric-300",
    contacted: "border-cyan-400/25 bg-cyan-400/10 text-cyan-400",
    qualified: "border-violet-400/30 bg-royal-500/10 text-royal-400",
    proposal: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    won: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    accepted: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    paid: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    approved: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    live: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    resolved: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    active: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    lost: "border-mist-500/20 bg-white/5 text-mist-500",
    declined: "border-mist-500/20 bg-white/5 text-mist-500",
    overdue: "border-rose-400/30 bg-rose-400/10 text-rose-400",
    critical: "border-rose-400/30 bg-rose-400/10 text-rose-400",
    high: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    medium: "border-electric-400/25 bg-electric-500/10 text-electric-300",
    low: "border-mist-400/20 bg-white/5 text-mist-400",
    draft: "border-mist-400/20 bg-white/5 text-mist-400",
    sent: "border-electric-400/25 bg-electric-500/10 text-electric-300",
    "pending-approval": "border-amber-400/25 bg-amber-400/10 text-amber-400",
    pending: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    open: "border-electric-400/25 bg-electric-500/10 text-electric-300",
    "in-progress": "border-royal-400/30 bg-royal-500/10 text-royal-400",
    onboarding: "border-cyan-400/25 bg-cyan-400/10 text-cyan-400",
    discovery: "border-mist-400/20 bg-white/5 text-mist-300",
    design: "border-royal-400/30 bg-royal-500/10 text-royal-400",
    build: "border-electric-400/25 bg-electric-500/10 text-electric-300",
    qa: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    launch: "border-cyan-400/25 bg-cyan-400/10 text-cyan-400",
    "on-hold": "border-rose-400/25 bg-rose-400/10 text-rose-400",
    scheduled: "border-royal-400/30 bg-royal-500/10 text-royal-400",
    completed: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    todo: "border-mist-400/20 bg-white/5 text-mist-400",
    review: "border-royal-400/30 bg-royal-500/10 text-royal-400",
    done: "border-mint-400/25 bg-mint-400/10 text-mint-400",
    dormant: "border-mist-500/20 bg-white/5 text-mist-500",
    "lead-captured": "border-mint-400/25 bg-mint-400/10 text-mint-400",
    handover: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    support: "border-cyan-400/25 bg-cyan-400/10 text-cyan-400",
    closed: "border-mist-500/20 bg-white/5 text-mist-500",
    normal: "border-electric-400/25 bg-electric-500/10 text-electric-300",
    urgent: "border-rose-400/30 bg-rose-400/10 text-rose-400",
    invited: "border-amber-400/25 bg-amber-400/10 text-amber-400",
    suspended: "border-rose-400/25 bg-rose-400/10 text-rose-400",
  };
  const label = status.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none", styles[status] ?? "border-white/10 bg-white/5 text-mist-300", className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}

export function FaqList({ items, title }: { items: ServiceFAQ[]; title?: string }) {
  return (
    <div>
      {title && <h2 className="mb-8 text-2xl font-semibold tracking-tight text-mist-50">{title}</h2>}
      <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
        {items.map((item, index) => (
          <details key={item.q} className="group py-5" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-left text-[15px] font-medium text-mist-100 marker:hidden [&::-webkit-details-marker]:hidden">
              {item.q}
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-mist-400 transition-transform group-open:rotate-180">
                <CaretDown size={13} weight="bold" />
              </span>
            </summary>
            <p className="mt-3 max-w-[70ch] pr-12 text-sm leading-7 text-mist-400">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-mist-300 transition hover:bg-white/[0.06] hover:text-white"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-mist-400">
        {icon ?? <CheckCircle size={22} />}
      </div>
      <h3 className="text-base font-medium text-mist-100">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-6 text-mist-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function InlineAlert({ tone = "info", title, children }: { tone?: "info" | "warning" | "success" | "danger"; title?: string; children: React.ReactNode }) {
  const map = {
    info: "border-electric-400/25 bg-electric-500/[0.07] text-electric-300",
    warning: "border-amber-400/25 bg-amber-400/[0.07] text-amber-400",
    success: "border-mint-400/25 bg-mint-400/[0.07] text-mint-400",
    danger: "border-rose-400/25 bg-rose-400/[0.07] text-rose-400",
  };
  return (
    <div className={cn("flex gap-3 rounded-xl border p-4 text-sm", map[tone])}>
      <WarningCircle size={18} className="mt-0.5 shrink-0" />
      <div>
        {title && <div className="font-medium text-current">{title}</div>}
        <div className="mt-1 leading-6 text-mist-300">{children}</div>
      </div>
    </div>
  );
}

export function CurrencyNote({ currency }: { currency: Currency }) {
  return (
    <p className="text-[11px] leading-5 text-mist-500">
      {currency === "NGN"
        ? "Naira starting prices for Nigeria. Final quotation follows discovery."
        : currency === "USD"
          ? "USD starting prices for international clients. Final quotation follows discovery."
          : "GBP figures are indicative conversions from USD. Invoicing currency is agreed before engagement."}
    </p>
  );
}
