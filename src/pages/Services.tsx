import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Compass, Cube, Handshake, Sparkle } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { ServiceIcon } from "../components/ui/ServiceIcon";
import { SERVICES } from "../data/services";
import { PRICING_GROUPS } from "../data/pricing";
import { usePageMeta } from "../lib/seo";
import { cn } from "../lib/utils";

const CATEGORIES = ["All", "Build", "Transform", "Operate"] as const;

export function ServicesPage() {
  usePageMeta("Services", "Website engineering, mobile applications, custom software, enterprise systems, AI automation, cloud engineering and technology consultancy.");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const services = SERVICES.filter((service) => category === "All" || service.category === category);

  return (
    <>
      <PageHero
        eyebrow="Services"
        title={<>Practical capability, <span className="gradient-text">commercially framed</span>.</>}
        description="From a credible first website to an AI-assisted operating platform: ten disciplines, one delivery standard. Every engagement starts with the problem and ends with something your team can run."
        actions={
          <>
            <Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>
            <Link to="/pricing" className="btn btn-secondary">View pricing</Link>
          </>
        }
        meta={[
          { label: "Core disciplines", value: "10 published services" },
          { label: "Engagement", value: "Project, retainer or advisory" },
          { label: "Markets", value: "Nigeria and international" },
        ]}
      />

      <section className="section border-t border-white/[0.06]">
        <div className="shell">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter services">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={category === item}
                  onClick={() => setCategory(item)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-xs transition",
                    category === item ? "border-electric-400/35 bg-electric-500/10 text-white" : "border-white/10 bg-white/[0.02] text-mist-400 hover:text-mist-100",
                  )}
                >
                  {item}
                  <span className="ml-2 font-mono text-[9px] text-mist-500">{item === "All" ? SERVICES.length : SERVICES.filter((s) => s.category === item).length}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-mist-500">Every service can be delivered as a standalone engagement or as part of a wider programme.</p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {services.map((service, index) => {
              const detail = service.hasDetail;
              return (
                <Reveal key={service.slug} delay={Math.min(index * 0.04, 0.2)}>
                  <div className={cn(
                    "group relative flex h-full flex-col overflow-hidden rounded-[22px] border p-6 transition hover:-translate-y-0.5",
                    index === 0 && category === "All"
                      ? "border-electric-400/25 bg-gradient-to-br from-electric-600/[0.12] via-ink-900 to-ink-900 md:col-span-2 xl:col-span-1"
                      : "border-white/[0.08] bg-white/[0.018] hover:border-white/[0.16] hover:bg-white/[0.035]",
                  )}>
                    <div className="flex items-center justify-between">
                      <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.035] text-electric-300">
                        <ServiceIcon name={service.icon} className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-mist-600">{service.category}</span>
                    </div>
                    <h2 className="mt-6 text-lg font-medium tracking-tight text-white">{service.name}</h2>
                    <p className="mt-2 text-[12.5px] leading-6 text-mist-400">{service.tagline}</p>
                    <p className="mt-3 line-clamp-3 text-[11.5px] leading-5 text-mist-500">{service.summary}</p>
                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {service.deliverables.slice(0, 2).map((item) => <span key={item} className="chip text-[9.5px]">{item}</span>)}
                    </div>
                    <div className="mt-auto flex items-center justify-between border-t border-white/[0.07] pt-5">
                      <span className="text-[10.5px] text-mist-500">From <span className="text-mist-300">{service.startingAt}</span></span>
                      {detail ? (
                        <Link to={`/services/${service.slug}`} className="flex items-center gap-1.5 text-[11px] text-white transition group-hover:gap-2.5">
                          Explore <ArrowUpRight size={13} />
                        </Link>
                      ) : (
                        <Link to="/start-project" className="flex items-center gap-1.5 text-[11px] text-white transition group-hover:gap-2.5">
                          Discuss <ArrowRight size={13} />
                        </Link>
                      )}
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal>
            <SectionHeading title="Three ways to work with us." description="The right engagement shape depends on whether you need a defined outcome, ongoing capacity or an independent view." />
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { icon: Cube, title: "Defined project", body: "A bounded outcome with agreed scope, milestones and acceptance criteria. Best for a new platform, website or automation programme.", points: ["Fixed scope and budget range", "Milestone-based delivery", "Handover and support options"] },
              { icon: Handshake, title: "Retained partnership", body: "Ongoing engineering capacity, improvements and support under a monthly plan with clear boundaries and reporting.", points: ["Monitoring and maintenance", "Monthly improvement allowance", "Priority support and advisory"] },
              { icon: Compass, title: "Independent advisory", body: "Assessment, options analysis and roadmap support when you need a clear decision before committing to a build.", points: ["Independent recommendations", "Cost and risk modelling", "No implementation obligation"] },
            ].map((model, index) => (
              <Reveal key={model.title} delay={index * 0.05}>
                <div className="flex h-full flex-col rounded-2xl border border-white/[0.08] bg-ink-900 p-6">
                  <model.icon size={21} className="text-electric-300" weight="duotone" />
                  <h3 className="mt-6 text-lg font-medium text-white">{model.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-6 text-mist-500">{model.body}</p>
                  <ul className="mt-5 space-y-2 border-t border-white/[0.07] pt-4">
                    {model.points.map((point) => <li key={point} className="flex items-start gap-2 text-[11.5px] text-mist-400"><Check size={11} weight="bold" className="mt-1 text-mint-400" />{point}</li>)}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="shell pb-8">
        <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-electric-400/20 bg-gradient-to-r from-electric-600/[0.10] via-ink-900 to-ink-900 p-6 md:flex-row md:items-center md:p-8">
          <div>
            <div className="flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.15em] text-electric-300"><Sparkle size={11} /> Not sure which service fits?</div>
            <h2 className="mt-3 text-lg font-medium text-white">Describe the problem. We will help choose the capability.</h2>
            <p className="mt-1.5 max-w-2xl text-[12px] leading-5 text-mist-500">The project assessment works without technical knowledge. It asks about the business, the friction and the outcome you want.</p>
          </div>
          <Link to="/start-project" className="btn btn-primary btn-sm shrink-0">Start a Project <ArrowRight size={14} /></Link>
        </div>
      </section>

      <CtaBand title="A published service catalogue. A bespoke scope." description="The list gives you a starting point. The engagement is designed around your operating reality, constraints and commercial case." />
    </>
  );
}
