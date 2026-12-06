import { Link } from "react-router-dom";
import { Check } from "@phosphor-icons/react";
import type { PricingGroup } from "../../data/pricing";
import { tierPrice } from "../../data/pricing";
import { useCurrency } from "../../lib/currency";
import { cn } from "../../lib/utils";
import { CurrencyToggle, CurrencyNote } from "../ui/Bits";

export function PricingGrid({ groups, compact = false }: { groups: PricingGroup[]; compact?: boolean }) {
  const { currency } = useCurrency();
  return (
    <div className="space-y-14">
      {groups.map((group) => (
        <div key={group.key}>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-white md:text-2xl">{group.title}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-mist-400">{group.description}</p>
            </div>
            {!compact && <Link to={`/services/${group.serviceSlug}`} className="text-xs text-electric-300 hover:text-white">Service details →</Link>}
          </div>
          <div className={cn("mt-6 grid gap-3", group.tiers.length >= 5 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4")}>
            {group.tiers.map((tier) => (
              <div
                key={tier.name}
                className={cn(
                  "relative flex flex-col rounded-2xl border p-5",
                  tier.popular
                    ? "border-electric-400/30 bg-gradient-to-b from-electric-600/[0.10] to-ink-900 shadow-[0_0_50px_-24px_rgba(77,124,255,0.6)]"
                    : "border-white/[0.08] bg-ink-900/70",
                )}
              >
                {tier.popular && (
                  <span className="absolute -top-2.5 left-4 rounded-full border border-electric-400/30 bg-ink-850 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.13em] text-electric-300">Most chosen</span>
                )}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-medium text-white">{tier.name}</h3>
                  {tier.suffix && <span className="text-[10px] text-mist-500">{tier.suffix}</span>}
                </div>
                <div className="mt-3 text-[22px] font-semibold tracking-tight text-white">{tierPrice(tier, currency)}</div>
                <p className="mt-2 min-h-[42px] text-[11.5px] leading-5 text-mist-500">{tier.blurb}</p>
                <ul className="mt-5 flex-1 space-y-2 border-t border-white/[0.07] pt-4">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-[11.5px] leading-5 text-mist-400">
                      <Check size={11} weight="bold" className="mt-1 shrink-0 text-mint-400" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link to="/start-project" className={cn("btn mt-5 w-full btn-sm", tier.popular ? "btn-primary" : "btn-secondary")}>
                  {tier.ngn === null && tier.usd === null ? "Request quotation" : "Start a Project"}
                </Link>
              </div>
            ))}
          </div>
          {group.note && <p className="mt-4 text-[11px] leading-5 text-mist-500">{group.note}</p>}
        </div>
      ))}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-medium text-mist-200">Need a different currency?</div>
          <div className="mt-1 text-[11px] text-mist-500">Switch display between NGN, USD and GBP. Quotation currency is agreed before engagement.</div>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <CurrencyToggle size="sm" />
          <CurrencyNote currency={currency} />
        </div>
      </div>
    </div>
  );
}
