import { Link } from "react-router-dom";
import { ArrowRight, Check, Compass, Cube, Handshake, ShieldCheck, Sparkle, WarningCircle } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { usePageMeta } from "../lib/seo";

const PRINCIPLES = [
  { icon: Compass, title: "Clarity before commitment", body: "We write down the problem, the assumptions and the trade-offs. A clear no is more useful than an expensive maybe." },
  { icon: Cube, title: "Engineering for operation", body: "We design for the people who will run the system, not only the people who commission it. Exceptions are part of the design." },
  { icon: ShieldCheck, title: "Security is a baseline", body: "Least privilege, validated inputs, protected secrets and audit history are not premium extras. They are the minimum standard." },
  { icon: Handshake, title: "Honest commercial boundaries", body: "We publish starting points, scope clearly and refuse to promise unlimited work. Good relationships survive clear terms." },
];

const PRACTICES = [
  { title: "Strategy & advisory", body: "Technology assessment, architecture, roadmap and independent options analysis." },
  { title: "Product & design", body: "Service design, interface systems, prototyping and accessibility." },
  { title: "Engineering", body: "Web, mobile, APIs, data and cloud delivery with testing and observability." },
  { title: "Intelligence", body: "AI agents, automation, retrieval systems and human approval workflows." },
  { title: "Operate", body: "Managed care, monitoring, security patching and continuous improvement." },
];

export function AboutPage() {
  usePageMeta("About TK", "TK Software Solutions is a technology consultancy and software engineering company working across Nigeria and international markets.");
  return (
    <>
      <PageHero
        eyebrow="About TK"
        title={<>A technology partner for the work that <span className="gradient-text">actually matters</span>.</>}
        description="TK Software Solutions is a technology consultancy and software engineering company. We help organisations turn operational complexity into dependable systems, with clear thinking and accountable delivery."
        actions={
          <>
            <Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>
            <Link to="/services" className="btn btn-secondary">Explore our services</Link>
          </>
        }
        meta={[
          { label: "Based in", value: "Lagos, Nigeria" },
          { label: "Serving", value: "Nigeria, UK, North America and beyond" },
          { label: "Model", value: "Advisory + engineering + managed care" },
        ]}
      />

      <section className="section border-t border-white/[0.06]">
        <div className="shell grid gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <div className="eyebrow mb-5">Our position</div>
            <h2 className="display-sm max-w-xl">Technology should make the business easier to run, not harder to explain.</h2>
            <div className="mt-7 space-y-4 text-[15px] leading-7 text-mist-400">
              <p>
                Too many technology projects succeed in delivery and fail in operation. The system launches, the team works around it, the spreadsheets return and the promised value never quite appears.
              </p>
              <p>
                We take a different starting point. Before design or code, we work with the people who operate the process. We look at the exceptions, the informal workarounds and the decisions that require judgement. That is where the real requirements live.
              </p>
              <p>
                The result is software that fits the work, AI that respects the boundaries of the business and a delivery relationship that leaves the client with more capability than it started with.
              </p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                { label: "Disciplines", value: "10" },
                { label: "Delivery markets", value: "3+" },
                { label: "Accountable team", value: "1" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="text-2xl font-semibold tracking-tight text-white">{stat.value}</div>
                  <div className="mt-1 text-[10px] uppercase tracking-[0.12em] text-mist-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="relative overflow-hidden rounded-[26px] border border-white/[0.1] bg-ink-880 p-6 md:p-8">
              <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-electric-600/15 blur-[90px]" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-mist-100">How our capability fits together</h3>
                  <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-mist-600">One team</span>
                </div>
                <div className="mt-7 space-y-2">
                  {PRACTICES.map((practice, index) => (
                    <div key={practice.title} className="group relative flex items-start gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 transition hover:border-white/[0.14] hover:bg-white/[0.04]">
                      <span className="font-mono text-[10px] text-electric-400/70">0{index + 1}</span>
                      <div>
                        <div className="text-[13px] font-medium text-mist-100">{practice.title}</div>
                        <div className="mt-1 text-[11.5px] leading-5 text-mist-500">{practice.body}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2 rounded-xl border border-mint-400/15 bg-mint-400/[0.05] px-4 py-3 text-[11px] text-mint-400">
                  <Check size={13} weight="bold" /> One accountable team from discovery through operation
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal>
            <SectionHeading title="Principles we do not trade away." description="These are not values on a wall. They shape scope, architecture and the conversations we have when a project gets difficult." />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map((principle, index) => (
              <Reveal key={principle.title} delay={index * 0.05}>
                <div className="flex h-full gap-5 rounded-2xl border border-white/[0.08] bg-ink-900 p-6">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-electric-400/20 bg-electric-500/[0.08] text-electric-300"><principle.icon size={20} weight="duotone" /></span>
                  <div>
                    <h3 className="text-[15px] font-medium text-white">{principle.title}</h3>
                    <p className="mt-2 text-[13px] leading-6 text-mist-500">{principle.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-white/[0.06]">
        <div className="shell grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <div className="eyebrow mb-5">What we will not do</div>
            <h2 className="display-sm max-w-lg">Boundaries make better partnerships.</h2>
            <p className="mt-6 max-w-lg text-[15px] leading-7 text-mist-400">
              We are clear about the things we do not sell, because vague promises create expensive expectations. If a requirement sits outside our model, we will say so and help you find the right path.
            </p>
            <Link to="/contact" className="btn btn-secondary mt-8">Discuss a requirement <ArrowRight size={15} /></Link>
          </Reveal>
          <div className="space-y-3">
            {[
              "We do not promise unlimited features, revisions or AI usage.",
              "We do not send AI-generated external messages or pricing without human approval.",
              "We do not hide third-party hosting, licence or AI usage costs inside a fixed price.",
              "We do not treat a visual mockup as a working delivery milestone.",
              "We do not hold client credentials or source code hostage.",
            ].map((line, index) => (
              <Reveal key={line} delay={index * 0.04}>
                <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <WarningCircle size={16} className="mt-0.5 shrink-0 text-amber-400" weight="duotone" />
                  <p className="text-[13px] leading-6 text-mist-300">{line}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal>
            <SectionHeading title="A delivery rhythm built around evidence." description="Each phase ends with something you can inspect, question and use. There is no long black box between kickoff and launch." />
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              { n: "01", title: "Discover", body: "Stakeholder interviews, process observation, systems review and a written problem statement." },
              { n: "02", title: "Design", body: "Target operating model, architecture, prototype and a scope with explicit exclusions." },
              { n: "03", title: "Deliver", body: "Usable increments, tested critical paths, security review and adoption support." },
              { n: "04", title: "Operate", body: "Monitoring, documentation, handover and a measured improvement cycle." },
            ].map((step, index) => (
              <Reveal key={step.n} delay={index * 0.05}>
                <div className="h-full rounded-2xl border border-white/[0.08] bg-ink-900 p-6">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-electric-300"><Sparkle size={12} /> Phase {step.n}</div>
                  <h3 className="mt-6 text-lg font-medium text-white">{step.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-6 text-mist-500">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="If the work matters, the partner matters." description="Tell us what you are trying to change. We will tell you honestly whether we are the right team to help, and what the first sensible step looks like." />
    </>
  );
}
