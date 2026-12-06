import { Link, useParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, CheckCircle, Target, WarningCircle } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { ServiceIcon } from "../components/ui/ServiceIcon";
import { getIndustry, INDUSTRIES } from "../data/industries";
import { CASE_STUDIES } from "../data/work";
import { usePageMeta } from "../lib/seo";
import { NotFoundPage } from "./NotFound";

export function IndustryDetailPage() {
  const { slug } = useParams();
  const industry = slug ? getIndustry(slug) : undefined;
  usePageMeta(industry?.name ?? "Industry", industry?.summary);
  if (!industry) return <NotFoundPage />;
  const work = industry.workSlug ? CASE_STUDIES.find((c) => c.slug === industry.workSlug) : undefined;
  const others = INDUSTRIES.filter((item) => item.slug !== industry.slug).slice(0, 3);

  return (
    <>
      <PageHero
        eyebrow="Industries"
        title={industry.name}
        description={industry.tagline + " " + industry.summary}
        actions={
          <>
            <Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>
            <Link to="/work" className="btn btn-secondary">See related work</Link>
          </>
        }
        meta={[
          { label: "Sector", value: industry.name },
          { label: "Focus", value: industry.modules.slice(0, 3).join(" · ") },
          { label: "Delivery", value: "Configured to your process" },
        ]}
      >
        <div className="pointer-events-none absolute right-8 top-36 hidden h-24 w-24 place-items-center rounded-2xl border border-white/10 bg-white/[0.03] text-electric-300/70 lg:grid">
          <ServiceIcon name={industry.icon} className="h-9 w-9" />
        </div>
      </PageHero>

      <section className="border-t border-white/[0.06] py-16 md:py-24">
        <div className="shell grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-400"><WarningCircle size={14} /> The operating reality</div>
            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-white md:text-3xl">What typically gets in the way.</h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-mist-400">These patterns recur across the sector. They are symptoms of disconnected information and unclear ownership, not a shortage of effort from the team.</p>
            <div className="mt-7 space-y-2.5">
              {industry.challenges.map((challenge) => (
                <div key={challenge} className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                  <p className="text-[12.5px] leading-6 text-mist-300">{challenge}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="grid gap-3 sm:grid-cols-2">
              {industry.systems.map((system) => (
                <div key={system.title} className="rounded-2xl border border-white/[0.08] bg-ink-880 p-5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg border border-electric-400/20 bg-electric-500/[0.08] text-electric-300"><Check size={14} weight="bold" /></span>
                  <h3 className="mt-5 text-[13px] font-medium text-white">{system.title}</h3>
                  <p className="mt-1.5 text-[11.5px] leading-6 text-mist-500">{system.detail}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {industry.modules.map((module) => <span key={module} className="chip">{module}</span>)}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-16 md:py-24">
        <div className="shell">
          <Reveal>
            <SectionHeading title="What changes when the pieces connect." description="These are the outcomes we design toward. They are agreed as measures before build, so success is not a matter of opinion at launch." />
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {industry.outcomes.map((outcome, index) => (
              <Reveal key={outcome} delay={index * 0.05}>
                <div className="h-full rounded-2xl border border-white/[0.08] bg-ink-900 p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] text-mist-600">0{index + 1}</span>
                    <CheckCircle size={15} className="text-mint-400" weight="duotone" />
                  </div>
                  <p className="mt-8 text-[13px] leading-6 text-mist-200">{outcome}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {work && (
        <section className="py-16 md:py-24">
          <div className="shell">
            <Reveal>
              <Link to={`/work/${work.slug}`} className="group grid overflow-hidden rounded-[26px] border border-white/[0.09] bg-ink-880 transition hover:border-white/[0.18] md:grid-cols-[1fr_1.1fr]">
                <div className={`relative flex min-h-[240px] flex-col justify-between bg-gradient-to-br p-7 ${work.accent}`}>
                  <div className="absolute inset-0 dot-bg opacity-20" />
                  <div className="relative flex items-center justify-between"><span className="chip">{work.industry}</span><span className="font-mono text-[10px] text-mist-400">{work.year}</span></div>
                  <div className="relative grid grid-cols-2 gap-4">
                    {work.metrics.slice(0, 2).map((metric) => (
                      <div key={metric.label}><div className="text-3xl font-semibold tracking-tight text-white">{metric.value}</div><div className="mt-1 text-[10px] leading-4 text-mist-400">{metric.label}</div></div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col justify-center p-7 md:p-10">
                  <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-mist-600">Related programme · {work.client}</p>
                  <h2 className="mt-3 text-xl font-medium leading-snug text-white md:text-2xl">{work.title}</h2>
                  <p className="mt-3 max-w-lg text-[13px] leading-6 text-mist-500">{work.summary}</p>
                  <div className="mt-6 flex items-center gap-2 text-xs text-electric-300 transition group-hover:gap-3">Read the case study <ArrowUpRight size={14} /></div>
                </div>
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-14">
        <div className="shell">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">Other sectors</h2>
            <Link to="/industries" className="text-xs text-electric-300 hover:text-white">All industries <ArrowRight size={12} className="ml-1 inline" /></Link>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {others.map((item) => (
              <Link key={item.slug} to={`/industries/${item.slug}`} className="group flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition hover:border-white/[0.16]">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-electric-300"><ServiceIcon name={item.icon} className="h-5 w-5" /></span>
                <div>
                  <div className="text-[12.5px] font-medium text-mist-100">{item.name}</div>
                  <div className="mt-0.5 line-clamp-1 text-[10.5px] text-mist-500">{item.tagline}</div>
                </div>
                <Target size={14} className="ml-auto text-mist-600 transition group-hover:text-electric-300" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title={`A ${industry.name.toLowerCase()} problem worth solving?`} description="Tell us where the process breaks down. We will review it against the patterns we know and tell you what a sensible first phase looks like." />
    </>
  );
}
