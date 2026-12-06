import { Link, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, CheckCircle, Stack, Target, Wrench } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { FaqList } from "../components/ui/Bits";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { ServiceIcon } from "../components/ui/ServiceIcon";
import { PricingGrid } from "../components/site/PricingGrid";
import { DETAILED_SERVICES, getService } from "../data/services";
import { PRICING_GROUPS, tierPrice } from "../data/pricing";
import { useCurrency } from "../lib/currency";
import { usePageMeta } from "../lib/seo";
import { NotFoundPage } from "./NotFound";

export function ServiceDetailPage() {
  const { slug } = useParams();
  const service = slug ? getService(slug) : undefined;
  usePageMeta(service?.name ?? "Service", service?.summary);
  const { currency } = useCurrency();

  if (!service || !service.hasDetail) return <NotFoundPage />;
  const group = service.pricingKey ? PRICING_GROUPS.find((g) => g.key === service.pricingKey) : undefined;
  const related = DETAILED_SERVICES.filter((item) => item.slug !== service.slug).slice(0, 3);
  const firstTier = group?.tiers[0];

  return (
    <>
      <PageHero
        eyebrow={`Services / ${service.category}`}
        title={service.name}
        description={service.tagline + " " + service.summary}
        actions={
          <>
            <Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>
            <Link to="/contact" className="btn btn-secondary">Ask a question</Link>
          </>
        }
        meta={[
          { label: "Starting from", value: firstTier ? tierPrice(firstTier, currency) : service.startingAt },
          { label: "Engagement", value: "Defined project or phased programme" },
          { label: "Delivery", value: "Nigeria and international" },
        ]}
      >
        <div className="pointer-events-none absolute right-8 top-36 hidden h-24 w-24 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-electric-300/70 lg:grid">
          <ServiceIcon name={service.icon} className="h-9 w-9" />
        </div>
      </PageHero>

      <section className="border-t border-white/[0.06] py-16 md:py-24">
        <div className="shell grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight text-white md:text-3xl">The challenge we solve</h2>
            <div className="mt-5 space-y-4 text-[15px] leading-7 text-mist-400">
              {service.overview.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
            <div className="mt-9">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist-500">Signals it is time to address this</h3>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {service.problems.map((problem) => (
                  <div key={problem} className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                    <p className="text-[12px] leading-5 text-mist-300">{problem}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="sticky top-28 rounded-[24px] border border-white/[0.1] bg-ink-880 p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-electric-400/20 bg-electric-500/10 text-electric-300"><ServiceIcon name={service.icon} className="h-5 w-5" /></span>
                <div>
                  <div className="text-xs font-medium text-mist-100">At a glance</div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-500">{service.category} service</div>
                </div>
              </div>
              <div className="mt-6 space-y-4 border-t border-white/[0.07] pt-5">
                {[
                  { label: "Best for", value: "Organisations with a defined operating problem and a decision-maker available." },
                  { label: "Typical starting point", value: firstTier ? `${tierPrice(firstTier, currency)}` : service.startingAt },
                  { label: "First step", value: "A project assessment, followed by a focused discovery conversation." },
                  { label: "Ongoing support", value: "Optional managed care with defined coverage and improvement allowance." },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-600">{row.label}</div>
                    <div className="mt-1.5 text-[12px] leading-5 text-mist-300">{row.value}</div>
                  </div>
                ))}
              </div>
              <Link to="/start-project" className="btn btn-primary mt-6 w-full btn-sm">Start a Project <ArrowRight size={14} /></Link>
              <p className="mt-3 text-center text-[10px] text-mist-600">No obligation. One business-day response target.</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-16 md:py-24">
        <div className="shell grid gap-12 md:grid-cols-2">
          <Reveal>
            <div className="flex items-center gap-2.5"><Stack size={18} className="text-electric-300" weight="duotone" /><h2 className="text-xl font-semibold text-white">What you receive</h2></div>
            <div className="mt-6 grid gap-2">
              {service.deliverables.map((deliverable, index) => (
                <div key={deliverable} className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-mint-400/25 bg-mint-400/10 text-mint-400"><Check size={11} weight="bold" /></span>
                  <div>
                    <span className="text-[12.5px] leading-5 text-mist-200">{deliverable}</span>
                    {index === 0 && <span className="ml-2 font-mono text-[8px] uppercase tracking-[0.1em] text-electric-300">Included</span>}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="flex items-center gap-2.5"><Target size={18} className="text-mint-400" weight="duotone" /><h2 className="text-xl font-semibold text-white">What good looks like</h2></div>
            <div className="mt-6 space-y-3">
              {service.outcomes.map((outcome, index) => (
                <div key={outcome} className="flex gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <span className="font-mono text-[10px] text-mist-600">0{index + 1}</span>
                  <p className="text-[12.5px] leading-5 text-mist-300">{outcome}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-xl border border-electric-400/15 bg-electric-600/[0.06] p-4 text-[11px] leading-5 text-mist-400">
              Outcomes are agreed as measures at the start of the engagement. We do not publish invented performance claims.
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="shell">
          <Reveal><SectionHeading title="How the engagement runs." description="A predictable rhythm with decision points, not a black box. Scope and acceptance criteria are agreed before build." /></Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] sm:grid-cols-2 xl:grid-cols-4">
            {service.process.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.05}>
                <div className="h-full bg-ink-900 p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-electric-400/70">0{index + 1}</span>
                    {index < service.process.length - 1 && <ArrowRight size={13} className="text-mist-700" />}
                  </div>
                  <h3 className="mt-8 text-[15px] font-medium text-white">{step.title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-mist-500">{step.detail}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-16 md:py-24">
        <div className="shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <div className="eyebrow mb-5">Applications</div>
            <h2 className="display-sm max-w-md">Where this creates the most leverage.</h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-mist-400">These are patterns, not packages. The right scope is determined by your process, data and commercial constraints.</p>
            <div className="mt-8 flex flex-wrap gap-1.5">
              {service.stack.map((item) => <span key={item} className="chip">{item}</span>)}
            </div>
          </Reveal>
          <div className="space-y-3">
            {service.useCases.map((useCase, index) => (
              <Reveal key={useCase.title} delay={index * 0.05}>
                <div className="flex gap-5 rounded-2xl border border-white/[0.08] bg-ink-900 p-5">
                  <span className="font-mono text-[10px] text-mist-600">0{index + 1}</span>
                  <div>
                    <h3 className="text-[13.5px] font-medium text-mist-100">{useCase.title}</h3>
                    <p className="mt-1.5 text-[12px] leading-6 text-mist-500">{useCase.detail}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {group && (
        <section className="border-t border-white/[0.06] py-16 md:py-24">
          <div className="shell">
            <Reveal>
              <SectionHeading eyebrow="Pricing" title="Published starting points." description="Every figure is a starting point. Final scope and price are confirmed after discovery, with third-party costs shown separately." />
            </Reveal>
            <div className="mt-10">
              <PricingGrid groups={[group]} compact />
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/pricing" className="btn btn-secondary btn-sm">View all pricing <ArrowRight size={13} /></Link>
              <Link to="/start-project" className="btn btn-primary btn-sm">Request an enterprise quotation</Link>
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-16 md:py-24">
        <div className="shell grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <div className="flex items-center gap-2.5"><Wrench size={18} className="text-electric-300" weight="duotone" /><h2 className="text-xl font-semibold text-white">Questions we hear often</h2></div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-mist-400">If your question is not here, ask us directly. We would rather clarify than let an assumption become a proposal.</p>
            <Link to="/contact" className="btn btn-secondary btn-sm mt-6">Ask a question <ArrowUpRight size={13} /></Link>
          </Reveal>
          <FaqList items={service.faqs} />
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="shell">
          <Reveal>
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-xl font-semibold text-white">Related capabilities</h2>
              <Link to="/services" className="text-xs text-electric-300 hover:text-white">All services <ArrowRight size={12} className="ml-1 inline" /></Link>
            </div>
          </Reveal>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {related.map((item) => (
              <Link key={item.slug} to={`/services/${item.slug}`} className="group rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 transition hover:-translate-y-0.5 hover:border-white/[0.16]">
                <ServiceIcon name={item.icon} className="h-5 w-5 text-electric-300" />
                <h3 className="mt-5 text-[14px] font-medium text-white">{item.name}</h3>
                <p className="mt-1.5 text-[11.5px] leading-5 text-mist-500">{item.tagline}</p>
                <div className="mt-4 flex items-center gap-1 text-[11px] text-mist-400 transition group-hover:gap-2 group-hover:text-white">Explore <ArrowRight size={12} /></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title={`A clearer path for your ${service.name.toLowerCase()} decision.`} description="Start with the assessment. We will review the context, identify what is missing and recommend a sensible first conversation." />
    </>
  );
}
