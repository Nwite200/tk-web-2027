import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Info, Sparkle } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { FaqList } from "../components/ui/Bits";
import { PricingGrid } from "../components/site/PricingGrid";
import { INTERNATIONAL_STARTING_PRICES, PRICING_GROUPS, formatPrice } from "../data/pricing";
import { useCurrency } from "../lib/currency";
import { usePageMeta } from "../lib/seo";
import { cn } from "../lib/utils";

const FAQ = [
  { q: "Are these fixed prices?", a: "No. Every figure is a starting point. We confirm scope and a final quotation after discovery. The published range helps you decide whether a conversation is commercially worthwhile before you speak to us." },
  { q: "What is included in the starting price?", a: "The relevant tier lists the typical inclusions. Third-party costs such as hosting, domains, payment fees, software licences and AI usage are shown separately unless a managed plan explicitly states otherwise." },
  { q: "Is VAT or withholding tax included?", a: "No. Prices exclude VAT and any applicable withholding or local taxes. Tax treatment is confirmed in the quotation and depends on the contracting entity and jurisdiction." },
  { q: "How do international prices work?", a: "USD is the default international reference. GBP figures are indicative conversions and are confirmed at quotation. The invoicing currency is agreed before work starts." },
  { q: "Can we pay in instalments?", a: "Yes, for defined projects we typically use a milestone-based schedule. Recurring plans are billed monthly or annually in advance. The schedule is written into the proposal." },
  { q: "Do you offer unlimited revisions or AI usage?", a: "No. Unlimited commitments create unclear expectations on both sides. We define included rounds, an improvement allowance and transparent handling of additional work or usage costs." },
  { q: "What if our budget is below the starting point?", a: "Tell us anyway. There may be a narrower first phase that creates real value. If the budget cannot support a responsible engagement, we will say so rather than reduce quality quietly." },
  { q: "How do I get an enterprise quotation?", a: "Start a project assessment or contact us directly. Enterprise engagements are scoped around governance, integration, security and support requirements, so they cannot be responsibly packaged as a fixed online price." },
];

export function PricingPage() {
  usePageMeta("Pricing", "Transparent starting prices for websites, mobile applications, custom software, AI automation, consultancy and managed services.");
  const { currency } = useCurrency();
  const [active, setActive] = useState(PRICING_GROUPS[0].key);
  const group = PRICING_GROUPS.find((g) => g.key === active) ?? PRICING_GROUPS[0];

  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={<>Clear starting points. <span className="gradient-text">No hidden theatre.</span></>}
        description="We publish indicative ranges so you can judge fit before a sales conversation. Every final quote follows discovery and separates third-party costs from our work."
        actions={
          <>
            <Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>
            <Link to="/contact" className="btn btn-secondary">Request a quotation</Link>
          </>
        }
        meta={[
          { label: "Display currencies", value: "NGN · USD · GBP" },
          { label: "Pricing basis", value: "Starting points, quoted after discovery" },
          { label: "Enterprise", value: "Custom scope and governance" },
        ]}
      />

      <section className="border-t border-white/[0.06] py-14 md:py-20">
        <div className="shell">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-medium text-white">Choose a service area</h2>
              <p className="mt-1 text-[12px] text-mist-500">All prices exclude VAT and third-party usage costs.</p>
            </div>
            <span className="chip"><Info size={12} /> Starting points, not final quotations</span>
          </div>
          <div className="mt-6 flex gap-2 overflow-x-auto pb-2 no-scrollbar" role="tablist" aria-label="Pricing categories">
            {PRICING_GROUPS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active === item.key}
                onClick={() => setActive(item.key)}
                className={cn(
                  "shrink-0 rounded-full border px-4 py-2 text-xs transition",
                  active === item.key ? "border-electric-400/35 bg-electric-500/10 text-white" : "border-white/10 bg-white/[0.02] text-mist-400 hover:text-white",
                )}
              >
                {item.title}
              </button>
            ))}
          </div>
          <div className="mt-8">
            <PricingGrid groups={[group]} compact />
          </div>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-14 md:py-20">
        <div className="shell grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <Reveal>
            <div className="eyebrow mb-5">International</div>
            <h2 className="display-sm max-w-md">A common reference for global clients.</h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-mist-400">USD is used as the default international reference. GBP display is indicative and confirmed at quotation. Nigerian clients are usually quoted in Naira.</p>
            <div className="mt-7 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 text-[11px] leading-5 text-mist-500">
              Currency selection on this site is a display preference. It does not create a fixed exchange rate or lock a price. Invoicing terms are agreed in writing.
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-ink-900">
              <div className="grid grid-cols-[1fr_auto_auto] gap-4 border-b border-white/[0.07] px-5 py-3 font-mono text-[9px] uppercase tracking-[0.14em] text-mist-600">
                <span>Engagement</span><span>USD</span><span>GBP (indicative)</span>
              </div>
              {INTERNATIONAL_STARTING_PRICES.map((row) => (
                <div key={row.label} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-white/[0.05] px-5 py-3.5 last:border-0">
                  <span className="text-[12px] text-mist-300">{row.label}</span>
                  <span className="font-mono text-[11px] text-mist-100">{formatPrice(row.usd, "USD", { starting: true })}</span>
                  <span className="font-mono text-[11px] text-mist-500">{formatPrice(row.usd, "GBP", { starting: true })}</span>
                </div>
              ))}
              <div className="grid grid-cols-[1fr_auto_auto] items-center gap-4 bg-white/[0.02] px-5 py-3.5">
                <span className="text-[12px] text-mist-300">Enterprise</span>
                <span className="font-mono text-[11px] text-mist-100">Custom</span>
                <span className="font-mono text-[11px] text-mist-500">Custom</span>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/start-project" className="btn btn-primary btn-sm">Request an enterprise quotation <ArrowRight size={13} /></Link>
              <span className="flex items-center gap-1.5 text-[10px] text-mist-500">Display: {currency}</span>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-14 md:py-20">
        <div className="shell">
          <Reveal><SectionHeading title="What every quotation makes clear." description="Clarity at the commercial boundary protects the delivery relationship. These points appear in every written proposal." /></Reveal>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: "Scope and exclusions", body: "What is included, what is not and what would trigger a change request." },
              { title: "Payment schedule", body: "Milestones or monthly billing, dates, currency and accepted methods." },
              { title: "Third-party costs", body: "Hosting, domains, licences, payment fees and usage-based AI costs." },
              { title: "Timeline and dependencies", body: "Delivery dates plus the client decisions and access required to hold them." },
              { title: "Acceptance criteria", body: "The evidence that a milestone is complete, agreed before build." },
              { title: "Support and ownership", body: "What happens after launch, who owns what and how handover works." },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.04}>
                <div className="flex h-full gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                  <Check size={15} className="mt-0.5 shrink-0 text-mint-400" weight="bold" />
                  <div>
                    <h3 className="text-[12.5px] font-medium text-mist-100">{item.title}</h3>
                    <p className="mt-1.5 text-[11.5px] leading-5 text-mist-500">{item.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-14 md:py-20">
        <div className="shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-electric-300"><Sparkle size={13} /> Pricing questions</div>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white">The commercial details, answered plainly.</h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-mist-400">If something is still unclear, ask before you commit. A short clarification now is cheaper than a disagreement later.</p>
          </Reveal>
          <FaqList items={FAQ} />
        </div>
      </section>

      <CtaBand title="A budget conversation is not a commitment." description="Tell us the outcome and the constraint. We will tell you what is realistic, what can be phased and whether a responsible engagement exists at your budget." />
    </>
  );
}
