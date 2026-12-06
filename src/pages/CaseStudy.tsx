import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Quotes } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { CASE_STUDIES, getCaseStudy } from "../data/work";
import { usePageMeta } from "../lib/seo";
import { NotFoundPage } from "./NotFound";

export function CaseStudyPage() {
  const { slug } = useParams();
  const study = slug ? getCaseStudy(slug) : undefined;
  usePageMeta(study?.title ?? "Case Study", study?.summary);
  if (!study) return <NotFoundPage />;
  const index = CASE_STUDIES.findIndex((item) => item.slug === study.slug);
  const next = CASE_STUDIES[(index + 1) % CASE_STUDIES.length];

  return (
    <>
      <PageHero
        eyebrow={`Our Work / ${study.industry}`}
        title={study.title}
        description={study.summary}
        actions={
          <>
            <Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>
            <Link to="/work" className="btn btn-secondary"><ArrowLeft size={14} /> All work</Link>
          </>
        }
        meta={[
          { label: "Client", value: study.client },
          { label: "Year", value: study.year },
          { label: "Services", value: study.services.join(" · ") },
        ]}
      />

      <section className="border-t border-white/[0.06]">
        <div className="shell grid grid-cols-2 gap-px overflow-hidden border-x border-b border-white/[0.08] bg-white/[0.06] md:grid-cols-4">
          {study.metrics.map((metric) => (
            <div key={metric.label} className="bg-ink-950 px-5 py-7 text-center md:py-9">
              <div className="text-3xl font-semibold tracking-tight text-white md:text-4xl">{metric.value}</div>
              <div className="mx-auto mt-2 max-w-[140px] text-[10px] uppercase leading-4 tracking-[0.12em] text-mist-500">{metric.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="shell grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <div className="eyebrow mb-5">The challenge</div>
            <h2 className="display-sm max-w-lg">What was not working.</h2>
            <div className="mt-7 space-y-4">
              {study.challenge.map((paragraph) => (
                <p key={paragraph} className="text-[14px] leading-7 text-mist-400">{paragraph}</p>
              ))}
            </div>
            <div className="mt-8 rounded-2xl border border-white/[0.08] bg-ink-880 p-5">
              <h3 className="flex items-center gap-2 text-[12px] font-medium text-mist-100"><Check size={14} className="text-mint-400" weight="bold" /> Operating principle</h3>
              <p className="mt-2 text-[12px] leading-6 text-mist-500">We did not begin by selecting technology. We began by making the workflow, ownership and failure points explicit.</p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="eyebrow mb-5">The approach</div>
            <h2 className="display-sm max-w-lg">How we worked.</h2>
            <div className="mt-7 space-y-2.5">
              {study.approach.map((step, i) => (
                <div key={step.title} className="flex gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <span className="font-mono text-[10px] text-electric-400/70">0{i + 1}</span>
                  <div>
                    <h3 className="text-[13px] font-medium text-mist-100">{step.title}</h3>
                    <p className="mt-1.5 text-[11.5px] leading-6 text-mist-500">{step.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-16 md:py-24">
        <div className="shell grid gap-12 lg:grid-cols-[1fr_0.7fr]">
          <Reveal>
            <SectionHeading title="The delivered solution." description="A focused implementation with the controls and reporting needed to operate it after launch." />
            <div className="mt-8 grid gap-2 sm:grid-cols-2">
              {study.solution.map((item) => (
                <div key={item} className="flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-ink-900 p-4">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-mint-400/25 bg-mint-400/10 text-mint-400"><Check size={10} weight="bold" /></span>
                  <p className="text-[12px] leading-5 text-mist-300">{item}</p>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="rounded-2xl border border-white/[0.08] bg-ink-900 p-6">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist-500">Stack and services</h3>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {study.stack.map((item) => <span key={item} className="chip">{item}</span>)}
              </div>
              <div className="mt-6 border-t border-white/[0.07] pt-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist-500">TK capabilities</div>
                <ul className="mt-3 space-y-2">
                  {study.services.map((service) => <li key={service} className="text-[12px] text-mist-300">{service}</li>)}
                </ul>
              </div>
              <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.05] p-3">
                <Quotes size={14} className="mt-0.5 shrink-0 text-amber-400" />
                <p className="text-[10.5px] leading-5 text-mist-500">{study.note}</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="shell">
          <Reveal>
            <Link to={`/work/${next.slug}`} className="group flex flex-col justify-between gap-5 rounded-[24px] border border-white/[0.09] bg-ink-880 p-6 transition hover:border-white/[0.18] md:flex-row md:items-center md:p-8">
              <div>
                <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-mist-600">Next case study</div>
                <h2 className="mt-2 max-w-2xl text-lg font-medium text-white md:text-xl">{next.title}</h2>
              </div>
              <span className="flex items-center gap-2 text-xs text-electric-300 transition group-hover:gap-3">Read next <ArrowRight size={14} /></span>
            </Link>
          </Reveal>
        </div>
      </section>

      <CtaBand title="Bring us the constraint, not the specification." description="If you can describe what is slowing the business down, we can help you work out whether software is the right answer and what to do first." />
    </>
  );
}
