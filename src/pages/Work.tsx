import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { CASE_STUDIES } from "../data/work";
import { usePageMeta } from "../lib/seo";

export function WorkPage() {
  usePageMeta("Our Work", "Selected TK Software Solutions delivery programmes across property, retail, education and professional services.");
  return (
    <>
      <PageHero
        eyebrow="Our Work"
        title={<>Delivery problems, <span className="gradient-text">not slideware</span>.</>}
        description="A selection of representative programmes. Each started with an operating constraint and ended with a system the team could use. Client details are anonymised where confidentiality applies."
        actions={<Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>}
        meta={[
          { label: "Programmes shown", value: "3 representative engagements" },
          { label: "Sectors", value: "Property, retail, education" },
          { label: "Roles", value: "Strategy, build and managed care" },
        ]}
      />

      <section className="section border-t border-white/[0.06]">
        <div className="shell space-y-5">
          {CASE_STUDIES.map((study, index) => (
            <Reveal key={study.slug} delay={index * 0.05}>
              <Link to={`/work/${study.slug}`} className="group block overflow-hidden rounded-[28px] border border-white/[0.09] bg-ink-880 transition hover:border-white/[0.18]">
                <div className="grid lg:grid-cols-[1.05fr_1fr]">
                  <div className={`relative flex min-h-[300px] flex-col justify-between overflow-hidden bg-gradient-to-br p-7 md:min-h-[360px] md:p-10 ${study.accent} ${index % 2 === 1 ? "lg:order-2" : ""}`}>
                    <div className="absolute inset-0 dot-bg opacity-20" />
                    <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full border border-white/10 bg-white/[0.03] blur-[1px]" />
                    <div className="relative flex items-center justify-between gap-3">
                      <span className="chip">{study.industry}</span>
                      <span className="font-mono text-[10px] text-mist-400">0{index + 1} · {study.year}</span>
                    </div>
                    <div className="relative">
                      <h2 className="max-w-lg text-2xl font-medium leading-tight text-white md:text-3xl">{study.title}</h2>
                      <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                        {study.metrics.map((metric) => (
                          <div key={metric.label}>
                            <div className="text-2xl font-semibold tracking-tight text-white">{metric.value}</div>
                            <div className="mt-1 text-[10px] leading-4 text-mist-400">{metric.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="relative flex items-center gap-2 text-[11px] text-white/60"><span className="h-px w-8 bg-white/30" />{study.client}</div>
                  </div>
                  <div className="flex flex-col justify-center p-7 md:p-10">
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-mist-600">Representative programme</p>
                    <p className="mt-3 max-w-xl text-[13.5px] leading-7 text-mist-400">{study.summary}</p>
                    <div className="mt-6 flex flex-wrap gap-1.5">
                      {study.services.map((service) => <span key={service} className="chip">{service}</span>)}
                    </div>
                    <div className="mt-7 flex items-center justify-between border-t border-white/[0.07] pt-5">
                      <span className="text-[11px] text-mist-500">Outcome-led delivery</span>
                      <span className="flex items-center gap-2 text-xs text-electric-300 transition group-hover:gap-3 group-hover:text-white">Read the case study <ArrowUpRight size={14} /></span>
                    </div>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        <div className="shell mt-8">
          <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 text-[11px] leading-6 text-mist-500">
            Transparency note: the programmes shown are illustrative of our delivery patterns. Client identities are anonymised and each page states the basis of its metrics. We do not publish invented client testimonials.
          </div>
        </div>
      </section>

      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal><SectionHeading title="How we judge a programme." description="Launch is not the success measure. The measure is whether the system is used, trusted and able to evolve without the original team." /></Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: "01", title: "Adoption", body: "Are the intended people using the system for the work it was built to support?" },
              { n: "02", title: "Reliability", body: "Does it behave predictably, and can the team recover quickly when something goes wrong?" },
              { n: "03", title: "Operability", body: "Can the business change rules, add users and understand its own data without us?" },
              { n: "04", title: "Value", body: "Has the measured friction reduced, and does the commercial case still hold?" },
            ].map((item, index) => (
              <Reveal key={item.n} delay={index * 0.05}>
                <div className="h-full rounded-2xl border border-white/[0.08] bg-ink-900 p-5">
                  <div className="font-mono text-[10px] text-electric-400/70">{item.n}</div>
                  <h3 className="mt-6 text-[13.5px] font-medium text-white">{item.title}</h3>
                  <p className="mt-2 text-[11.5px] leading-6 text-mist-500">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="A delivery pattern you recognise?" description="If your programme is drifting from its original outcome, start with a focused assessment. We will help you see what is worth keeping and what needs to change." />
    </>
  );
}
