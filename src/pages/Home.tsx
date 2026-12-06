import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChatCircleDots,
  Check,
  CheckCircle,
  Cube,
  Lightning,
  LockKey,
  ShieldCheck,
  Sparkle,
  Target,
  TrendUp,
} from "@phosphor-icons/react";
import { DashboardShowcase } from "../components/dashboard/DashboardShowcase";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { ServiceIcon } from "../components/ui/ServiceIcon";
import { CurrencyToggle, CurrencyNote } from "../components/ui/Bits";
import { CtaBand, ExternalArrow } from "../components/ui/PageHero";
import { useCurrency } from "../lib/currency";
import { PRICING_GROUPS, tierPrice } from "../data/pricing";
import { INDUSTRIES } from "../data/industries";
import { CASE_STUDIES } from "../data/work";
import { ARTICLES } from "../data/insights";
import { cn } from "../lib/utils";
import { usePageMeta } from "../lib/seo";

const CAPABILITIES = [
  { icon: Cube, title: "End-to-end delivery", body: "Strategy, design, engineering and managed care under one accountable team." },
  { icon: Target, title: "Nigeria + international", body: "Naira, USD and GBP engagement models with the same delivery standard." },
  { icon: ShieldCheck, title: "AI with guardrails", body: "Grounded data, human approval and audit trails built into every agent." },
  { icon: LockKey, title: "Operable by design", body: "Documentation, handover and support so your team is never held hostage." },
];

const PRINCIPLES = [
  { title: "Start with the operating problem", body: "Technology is only useful when it removes a real constraint. We begin with the work, the exceptions and the cost of getting it wrong." },
  { title: "Design for the people who operate it", body: "A system that the team avoids is an expensive failure. Adoption, clarity and exception handling are part of the engineering brief." },
  { title: "Leave the client stronger", body: "Clear documentation, sensible architecture and honest handover. You should be able to continue without us, even if you choose not to." },
];

const PROCESS = [
  { n: "01", title: "Discover", body: "We map the workflow, the constraints and the commercial outcome. No solution is proposed before the problem is understood.", deliverable: "Scope, risks and success measures" },
  { n: "02", title: "Design", body: "We design the operating model and the interface together, testing the critical path before production code.", deliverable: "Architecture and validated prototype" },
  { n: "03", title: "Build", body: "We deliver in usable slices with security, testing and observability as part of the definition of done.", deliverable: "Working software, not status theatre" },
  { n: "04", title: "Operate", body: "We launch with monitoring, documentation and a support path. Then we improve against evidence.", deliverable: "A system your team can own" },
];

const SERVICE_CARDS = [
  { slug: "website-engineering", icon: "code", name: "Website Engineering", body: "Digital credibility, content operations and lead capture.", price: "From ₦250,000" },
  { slug: "mobile-applications", icon: "device", name: "Mobile Applications", body: "Customer and field products for iOS and Android.", price: "From ₦1.5m" },
  { slug: "cloud-engineering", icon: "cloud", name: "Cloud Engineering", body: "Reliable infrastructure, integrations and observability.", price: "From ₦1.5m" },
  { slug: "enterprise-systems", icon: "buildings", name: "Enterprise Systems", body: "Connected operations, controls and reporting.", price: "From ₦7.5m" },
];

function HeroOrnament({ side }: { side: "left" | "right" }) {
  return (
    <div className={cn("pointer-events-none absolute top-[16%] hidden h-[640px] w-[38%] md:block xl:top-[14%] xl:h-[700px] xl:w-[46%]", side === "left" ? "left-0" : "right-0")} aria-hidden="true">
      <div className={cn(
        "absolute top-12 h-[320px] w-[320px] rounded-[110px] border border-electric-300/25 bg-[linear-gradient(135deg,rgba(74,125,255,0.42),rgba(24,26,102,0.06)_55%,rgba(140,92,255,0.26))] shadow-[inset_0_0_100px_rgba(120,160,255,0.24),inset_0_1px_0_rgba(255,255,255,0.12),0_0_80px_rgba(50,90,255,0.16)] lg:h-[420px] lg:w-[420px] xl:h-[520px] xl:w-[520px] xl:rounded-[150px]",
        side === "left" ? "left-[-18%] rotate-[18deg]" : "right-[-18%] rotate-[-18deg]",
      )}>
        <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-electric-300/40 to-transparent" />
      </div>
      <div className={cn(
        "absolute top-[230px] h-[200px] w-[300px] rounded-[80px] border border-white/[0.07] bg-[linear-gradient(160deg,rgba(84,124,255,0.14),rgba(8,8,36,0.05))] backdrop-blur-[3px] lg:top-[285px] lg:h-[240px] lg:w-[360px] xl:top-[330px] xl:h-[280px] xl:w-[430px]",
        side === "left" ? "left-[2%] rotate-[-9deg]" : "right-[2%] rotate-[9deg]",
      )}>
        <div className="absolute inset-x-16 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      </div>
      <div className={cn("absolute h-3 w-3 rounded-full bg-cyan-300/90 shadow-[0_0_24px_8px_rgba(85,201,255,0.38)]", side === "left" ? "left-[20%] top-[30%]" : "right-[20%] top-[30%]")} />
      <div className={cn("absolute h-px w-[46%] bg-gradient-to-r from-transparent via-electric-300/50 to-transparent blur-[0.5px]", side === "left" ? "left-[6%] top-[63%] rotate-[14deg]" : "right-[6%] top-[63%] -rotate-[14deg]")} />
      <div className={cn("absolute h-32 w-32 rounded-full bg-electric-600/25 blur-[60px] xl:h-40 xl:w-40 xl:bg-electric-600/30 xl:blur-[70px]", side === "left" ? "left-[8%] top-[38%]" : "right-[8%] top-[38%]")} />
    </div>
  );
}

function IndustryExplorer() {
  const [active, setActive] = useState(INDUSTRIES[0].slug);
  const industry = INDUSTRIES.find((i) => i.slug === active) ?? INDUSTRIES[0];
  return (
    <div className="mt-12 grid gap-3 lg:grid-cols-[300px_1fr]">
      <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar lg:flex-col lg:overflow-visible lg:pb-0" role="tablist" aria-label="Industries">
        {INDUSTRIES.map((item, index) => (
          <button
            key={item.slug}
            type="button"
            role="tab"
            aria-selected={active === item.slug}
            onClick={() => setActive(item.slug)}
            className={cn(
              "group flex shrink-0 items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-all lg:w-full",
              active === item.slug
                ? "border-electric-400/30 bg-gradient-to-r from-electric-500/[0.12] to-transparent"
                : "border-transparent bg-white/[0.015] hover:border-white/10 hover:bg-white/[0.04]",
            )}
          >
            <span className={cn("font-mono text-[10px]", active === item.slug ? "text-electric-300" : "text-mist-600")}>0{index + 1}</span>
            <span className={cn("flex-1 whitespace-nowrap text-sm", active === item.slug ? "text-white" : "text-mist-400 group-hover:text-mist-200")}>{item.name}</span>
            <ArrowUpRight size={13} className={active === item.slug ? "text-electric-300" : "text-mist-600"} />
          </button>
        ))}
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-ink-880 p-6 md:p-9">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-electric-600/15 blur-[80px]" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="eyebrow-plain">Industry focus</div>
              <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">{industry.name}</h3>
            </div>
            <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-electric-300">
              <ServiceIcon name={industry.icon} className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-mist-400">{industry.summary}</p>
          <div className="mt-7 grid gap-6 sm:grid-cols-2">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist-500">What we connect</div>
              <ul className="mt-3 space-y-2.5">
                {industry.systems.slice(0, 3).map((system) => (
                  <li key={system.title} className="flex items-start gap-2 text-[13px] leading-6 text-mist-300">
                    <Check size={13} className="mt-1 shrink-0 text-mint-400" weight="bold" />
                    {system.title}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist-500">Typical modules</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {industry.modules.slice(0, 5).map((module) => <span key={module} className="chip">{module}</span>)}
              </div>
            </div>
          </div>
          <div className="mt-7 flex items-center gap-4">
            <Link to={`/industries/${industry.slug}`} className="btn btn-secondary btn-sm">
              Explore {industry.name} <ArrowRight size={13} />
            </Link>
            {industry.workSlug && <Link to={`/work/${industry.workSlug}`} className="text-xs text-mist-400 underline decoration-white/20 underline-offset-4 transition hover:text-white">See related work</Link>}
          </div>
        </div>
      </div>
    </div>
  );
}

function AiPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[36px] bg-royal-600/10 blur-[50px]" />
      <div className="relative overflow-hidden rounded-[24px] border border-white/[0.12] bg-ink-900/95 shadow-[0_40px_100px_-40px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-royal-500/15 text-royal-400"><Sparkle size={13} weight="fill" /></span>
            <span className="text-xs font-medium text-mist-100">Lead Intelligence · assessment</span>
          </div>
          <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-amber-400">Human review</span>
        </div>
        <div className="p-5">
          <div className="flex items-center gap-5">
            <div className="relative grid h-[84px] w-[84px] shrink-0 place-items-center">
              <svg viewBox="0 0 84 84" className="absolute inset-0 -rotate-90">
                <circle cx="42" cy="42" r="36" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="5" />
                <circle cx="42" cy="42" r="36" fill="none" stroke="url(#score-grad)" strokeWidth="5" strokeLinecap="round" strokeDasharray="226" strokeDashoffset="45" />
                <defs>
                  <linearGradient id="score-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5b8dff" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="text-center">
                <div className="text-xl font-semibold text-white">80</div>
                <div className="font-mono text-[7px] uppercase tracking-[0.1em] text-mist-500">Score</div>
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-white">Priority opportunity</div>
              <p className="mt-1 text-[11px] leading-5 text-mist-400">Problem clarity and budget alignment are strong. Decision authority is unconfirmed.</p>
            </div>
          </div>
          <div className="mt-5 space-y-2.5">
            {[
              { label: "Problem clarity", value: 92 },
              { label: "Budget alignment", value: 84 },
              { label: "Timeline", value: 85 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-[10px]"><span className="text-mist-500">{row.label}</span><span className="font-mono text-mist-300">{row.value}</span></div>
                <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-gradient-to-r from-electric-500 to-royal-400" style={{ width: `${row.value}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.13em] text-mist-500"><CheckCircle size={10} className="text-mint-400" /> Next step</div>
            <p className="mt-1.5 text-[11px] leading-5 text-mist-300">Schedule a 30-minute discovery call within two business days and confirm the commercial decision-maker.</p>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[9px] text-mist-600">
            <span>Grounded in the submitted enquiry</span>
            <span className="font-mono">v1.4 rule engine</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  usePageMeta("Build Smarter. Operate Better. Grow Faster.", "TK Software Solutions helps organisations transform operations through custom software engineering, AI-powered automation and strategic technology consultancy.");
  const { currency } = useCurrency();
  const website = PRICING_GROUPS.find((g) => g.key === "website")!;
  const aiGroup = PRICING_GROUPS.find((g) => g.key === "ai")!;
  const managed = PRICING_GROUPS.find((g) => g.key === "managed")!;
  const pricePreviews = [
    { group: website, tier: website.tiers[1], label: "Website", note: "For established businesses that need a stronger digital presence." },
    { group: aiGroup, tier: aiGroup.tiers[2], label: "Automation", note: "A joined-up automation programme across teams and systems." },
    { group: managed, tier: managed.tiers[1], label: "Managed care", note: "Support plus a monthly engineering improvement allowance." },
  ];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden pb-24 pt-32 md:pb-32 md:pt-40">
        <div className="pointer-events-none absolute inset-0">
          <div className="hero-tiles" />
          <div className="absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-ink-950 via-ink-950/60 to-transparent" />
          <HeroOrnament side="left" />
          <HeroOrnament side="right" />
          <div className="absolute left-1/2 top-[58%] h-[300px] w-[900px] -translate-x-1/2 rounded-full bg-electric-600/10 blur-[110px]" />
          <div className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-ink-950 to-transparent" />
        </div>

        <div className="shell relative text-center">
          <div className="animate-rise" style={{ animationDelay: "60ms" }}>
            <div className="mx-auto inline-flex items-center gap-2.5 sm:gap-3">
              <span className="hidden h-px w-10 bg-gradient-to-r from-transparent to-electric-400/70 sm:block md:w-28" />
              <span className="h-1.5 w-1.5 rounded-full bg-electric-400 shadow-[0_0_14px_4px_rgba(107,147,255,0.55)] animate-pulse-soft" />
              <span className="whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.19em] text-mist-300 sm:text-[10px] sm:tracking-[0.24em] md:text-[11px] md:tracking-[0.26em]">Technology • AI • Innovation</span>
              <span className="h-1.5 w-1.5 rounded-full bg-royal-400 shadow-[0_0_14px_4px_rgba(154,123,255,0.45)] animate-pulse-soft" />
              <span className="hidden h-px w-10 bg-gradient-to-l from-transparent to-royal-400/70 sm:block md:w-28" />
            </div>
          </div>

          <h1 className="display mx-auto mt-9 max-w-[1000px] text-white animate-rise" style={{ animationDelay: "140ms" }}>
            Build Smarter. Operate Better.
            <br />
            <span className="gradient-text">Grow Faster.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-[640px] text-[15px] leading-7 text-mist-300 md:text-[17px] md:leading-8 animate-rise" style={{ animationDelay: "220ms" }}>
            TK Software Solutions helps organisations transform their operations through intelligent software engineering, AI-powered automation and strategic technology consultancy.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row animate-rise" style={{ animationDelay: "300ms" }}>
            <Link to="/start-project" className="btn btn-primary w-full sm:w-auto">
              Start a Project
              <ArrowRight size={16} weight="bold" />
            </Link>
            <Link to="/services" className="btn btn-secondary w-full sm:w-auto">
              Explore Our Services
            </Link>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-mist-500 animate-rise" style={{ animationDelay: "360ms" }}>
            <span className="flex items-center gap-1.5"><CheckCircle size={12} className="text-mint-400" /> Discovery-first</span>
            <span className="flex items-center gap-1.5"><CheckCircle size={12} className="text-mint-400" /> Nigeria + international</span>
            <span className="flex items-center gap-1.5"><CheckCircle size={12} className="text-mint-400" /> No obligation</span>
          </div>
        </div>

        <div className="shell-wide relative z-20 mt-16 md:mt-24">
          <DashboardShowcase />
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="relative border-y border-white/[0.07] bg-ink-900/50">
        <div className="shell grid divide-y divide-white/[0.07] sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
          {CAPABILITIES.map((item, index) => (
            <div key={item.title} className={cn("flex gap-3.5 py-6 sm:px-6", index === 0 && "sm:pl-0 lg:pl-0", index > 0 && "sm:border-t-0")}>
              <item.icon size={18} className="mt-0.5 shrink-0 text-electric-300" weight="duotone" />
              <div>
                <h3 className="text-[13px] font-medium text-mist-100">{item.title}</h3>
                <p className="mt-1.5 text-[11.5px] leading-5 text-mist-500">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* INTRO */}
      <section className="section relative overflow-hidden">
        <div className="pointer-events-none absolute right-0 top-1/4 h-[420px] w-[420px] rounded-full bg-royal-600/[0.08] blur-[120px]" />
        <div className="shell grid gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <Reveal>
            <div className="eyebrow mb-5">The practice</div>
            <h2 className="display-sm max-w-xl text-mist-50">We do not sell software. We remove the friction that slows good businesses down.</h2>
            <p className="mt-6 max-w-lg text-[15px] leading-7 text-mist-400">
              TK Software Solutions is a technology consultancy and engineering company. We work with leadership and operational teams to design systems that make the work clearer, faster and easier to govern.
            </p>
            <p className="mt-4 max-w-lg text-[15px] leading-7 text-mist-400">
              From a first website to an AI-assisted operating platform, the standard is the same: understand the problem, build the smallest sensible thing well and leave the client able to operate it.
            </p>
            <Link to="/about" className="btn btn-secondary mt-8">
              More about TK <ArrowRight size={15} />
            </Link>
          </Reveal>

          <div className="space-y-3">
            {PRINCIPLES.map((principle, index) => (
              <Reveal key={principle.title} delay={index * 0.08}>
                <div className="group flex gap-5 rounded-2xl border border-white/[0.08] bg-white/[0.018] p-5 transition hover:border-white/[0.15] hover:bg-white/[0.035] md:p-6">
                  <span className="font-mono text-[11px] text-electric-400/70">0{index + 1}</span>
                  <div>
                    <h3 className="text-[15px] font-medium text-mist-100">{principle.title}</h3>
                    <p className="mt-2 text-[13px] leading-6 text-mist-500">{principle.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
            <div className="flex items-center justify-between rounded-2xl border border-electric-400/15 bg-gradient-to-r from-electric-600/[0.08] to-transparent px-5 py-4">
              <p className="text-[12px] text-mist-400">Our delivery model is documented in our client charter.</p>
              <Link to="/terms" className="text-[11px] text-electric-300 hover:text-white">Read terms <ExternalArrow /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section relative border-t border-white/[0.06] bg-ink-900/30">
        <div className="shell">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              title="Capability where it creates leverage."
              description="Six core disciplines, one delivery standard. Every engagement is scoped around a commercial outcome, not a list of features."
            />
            <Link to="/services" className="btn btn-secondary btn-sm shrink-0">View all services <ArrowRight size={14} /></Link>
          </Reveal>

          <div className="mt-12 grid gap-4 lg:grid-cols-12">
            <Reveal className="lg:col-span-7">
              <div className="group relative h-full overflow-hidden rounded-[24px] border border-white/[0.1] bg-ink-880 p-7 transition hover:border-electric-400/25 md:p-9">
                <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-electric-600/15 blur-[80px]" />
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-electric-400/25 bg-electric-500/10 text-electric-300">
                      <ServiceIcon name="layers" className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-mist-600">Custom software</span>
                  </div>
                  <h3 className="mt-7 max-w-md text-2xl font-semibold tracking-tight text-white">Software shaped around how your business actually works.</h3>
                  <p className="mt-3 max-w-lg text-sm leading-7 text-mist-400">
                    Replace spreadsheet coordination and disconnected tools with a dependable operational system: clear ownership, reliable data, controls and reporting.
                  </p>
                  <div className="mt-7 grid gap-2 sm:grid-cols-3">
                    {[
                      { label: "Enquiry captured", tone: "border-white/10 text-mist-300", icon: "chat" },
                      { label: "Triage + owner", tone: "border-electric-400/25 text-electric-300", icon: "target" },
                      { label: "Outcome logged", tone: "border-mint-400/20 text-mint-400", icon: "check" },
                    ].map((step) => (
                      <div key={step.label} className={cn("flex items-center gap-2 rounded-xl border bg-white/[0.025] px-3 py-3", step.tone)}>
                        {step.icon === "chat" ? <ChatCircleDots size={14} /> : step.icon === "target" ? <Target size={14} /> : <CheckCircle size={14} />}
                        <span className="text-[11px]">{step.label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-5">
                    <span className="text-xs text-mist-500">Starting from <span className="text-mist-200">₦1,500,000+</span></span>
                    <Link to="/services/custom-software" className="flex items-center gap-1.5 text-xs text-white transition group-hover:gap-2.5">Explore custom software <ArrowRight size={13} /></Link>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.06} className="lg:col-span-5">
              <div className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-royal-400/20 bg-gradient-to-br from-royal-600/[0.16] via-ink-880 to-ink-900 p-7 md:p-9">
                <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-royal-600/20 blur-[90px]" />
                <div className="relative flex flex-1 flex-col">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-royal-400/25 bg-royal-500/10 text-royal-400"><Sparkle size={20} weight="duotone" /></span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-royal-400/80">AI + automation</span>
                  </div>
                  <h3 className="mt-7 text-2xl font-semibold tracking-tight text-white">Automate the work, not the judgement.</h3>
                  <p className="mt-3 text-sm leading-7 text-mist-400">
                    Agents and workflows with grounded data, clear permissions and human approval at the points that matter.
                  </p>
                  <ul className="mt-6 space-y-2.5">
                    {["Lead intelligence with transparent scoring", "Human approval for external actions", "Usage, cost and audit visibility"].map((item) => (
                      <li key={item} className="flex items-start gap-2 text-[12.5px] leading-6 text-mist-300"><Check size={13} weight="bold" className="mt-1 text-royal-400" />{item}</li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-center justify-between border-t border-white/[0.07] pt-5">
                    <span className="text-xs text-mist-500">From <span className="text-mist-200">₦500,000+</span></span>
                    <Link to="/services/ai-automation" className="flex items-center gap-1.5 text-xs text-white transition group-hover:gap-2.5">Explore AI <ArrowRight size={13} /></Link>
                  </div>
                </div>
              </div>
            </Reveal>

            {SERVICE_CARDS.map((service, index) => (
              <Reveal key={service.slug} delay={index * 0.04} className="lg:col-span-3">
                <Link to={`/services/${service.slug}`} className="group flex h-full flex-col rounded-[20px] border border-white/[0.08] bg-white/[0.018] p-5 transition hover:-translate-y-0.5 hover:border-white/[0.16] hover:bg-white/[0.04]">
                  <div className="flex items-center justify-between">
                    <ServiceIcon name={service.icon} className="h-5 w-5 text-electric-300" />
                    <ArrowUpRight size={14} className="text-mist-600 transition group-hover:text-white" />
                  </div>
                  <h3 className="mt-6 text-[15px] font-medium text-mist-100">{service.name}</h3>
                  <p className="mt-2 text-[12px] leading-5 text-mist-500">{service.body}</p>
                  <div className="mt-auto pt-5 text-[11px] text-mist-500">{service.price}</div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* INDUSTRIES */}
      <section className="section border-t border-white/[0.06]">
        <div className="shell">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <SectionHeading
                title="Sector context, not generic software."
                description="The work is different in every industry. The patterns we build are not. Select a sector to see how we approach it."
              />
              <Link to="/industries" className="btn btn-secondary btn-sm">All industries <ArrowRight size={14} /></Link>
            </div>
            <IndustryExplorer />
          </Reveal>
        </div>
      </section>

      {/* WORK */}
      <section className="section border-t border-white/[0.06] bg-ink-900/30">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-5">
            <SectionHeading title="Selected delivery programmes." description="Representative engagements, anonymised where required. Each one started with an operating problem, not a technology preference." />
            <Link to="/work" className="btn btn-secondary btn-sm">View our work <ArrowRight size={14} /></Link>
          </Reveal>

          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            {CASE_STUDIES.map((study, index) => (
              <Reveal key={study.slug} delay={index * 0.06} className={index === 0 ? "lg:col-span-2" : ""}>
                <Link
                  to={`/work/${study.slug}`}
                  className={cn(
                    "group relative flex h-full overflow-hidden rounded-[24px] border border-white/[0.09] bg-ink-880 transition hover:border-white/[0.18]",
                    index === 0 ? "flex-col md:flex-row" : "flex-col",
                  )}
                >
                  <div className={cn("relative overflow-hidden bg-gradient-to-br p-6 md:p-8", study.accent, index === 0 ? "md:w-[46%]" : "")}>
                    <div className="absolute inset-0 dot-bg opacity-20" />
                    <div className="relative flex h-full min-h-[160px] flex-col justify-between">
                      <div className="flex items-center justify-between gap-3">
                        <span className="chip">{study.industry}</span>
                        <span className="font-mono text-[10px] text-mist-400">{study.year}</span>
                      </div>
                      <div className="mt-8 grid grid-cols-2 gap-3">
                        {study.metrics.slice(0, 2).map((metric) => (
                          <div key={metric.label}>
                            <div className="text-2xl font-semibold tracking-tight text-white md:text-3xl">{metric.value}</div>
                            <div className="mt-1 text-[10px] leading-4 text-mist-400">{metric.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className={cn("flex flex-1 flex-col p-6 md:p-8", index === 0 ? "md:justify-center" : "")}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-mist-600">{study.client}</p>
                        <h3 className="mt-2 max-w-xl text-lg font-medium leading-snug text-mist-100 md:text-xl">{study.title}</h3>
                      </div>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 text-mist-400 transition group-hover:border-white/20 group-hover:text-white">
                        <ArrowUpRight size={15} />
                      </span>
                    </div>
                    <p className="mt-3 max-w-xl text-[12.5px] leading-6 text-mist-500">{study.summary}</p>
                    <div className="mt-6 flex flex-wrap gap-1.5">
                      {study.services.slice(0, 3).map((service) => <span key={service} className="chip text-[10px]">{service}</span>)}
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-[11px] text-mist-600">Case studies are illustrative of TK delivery patterns. Client details are anonymised and programme metrics are noted on each page.</p>
        </div>
      </section>

      {/* WHY TK */}
      <section className="section relative overflow-hidden border-t border-white/[0.06]">
        <div className="pointer-events-none absolute left-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_10%_30%,rgba(47,99,244,0.08),transparent_60%)]" />
        <div className="shell relative grid gap-14 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            <div className="eyebrow mb-5">Why TK</div>
            <h2 className="display-sm max-w-lg">A senior partner, not a production line.</h2>
            <p className="mt-6 max-w-md text-[15px] leading-7 text-mist-400">
              We keep the team close to the problem and the decisions. That means fewer handoffs, clearer accountability and a system that reflects the business rather than a template.
            </p>
            <div className="mt-9 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-7">
              {[
                { value: "10", label: "service disciplines" },
                { value: "3", label: "currency markets" },
                { value: "1", label: "accountable team" },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-3xl font-semibold tracking-tight text-white">{stat.value}</div>
                  <div className="mt-1.5 text-[11px] leading-4 text-mist-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </Reveal>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Target, title: "Commercial framing", body: "Every scope is tied to a measurable operating or commercial outcome, with assumptions written down." },
              { icon: ShieldCheck, title: "Security by default", body: "Least-privilege access, server-side validation, rate limits and audit logs are standard, not add-ons." },
              { icon: Lightning, title: "Small, usable releases", body: "Working increments get into real hands early, reducing the risk of a long build that misses the mark." },
              { icon: TrendUp, title: "Built to continue", body: "Documentation, handover and managed support options so value does not leave with the original team." },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05}>
                <div className="h-full rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                  <item.icon size={19} className="text-electric-300" weight="duotone" />
                  <h3 className="mt-5 text-sm font-medium text-mist-100">{item.title}</h3>
                  <p className="mt-2 text-[12px] leading-6 text-mist-500">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal>
            <SectionHeading title="Four phases. No theatre." description="A delivery rhythm that keeps decisions close to evidence and the client in control of the commercial moments." />
          </Reveal>
          <div className="relative mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.06] md:grid-cols-2 xl:grid-cols-4">
            {PROCESS.map((step, index) => (
              <Reveal key={step.n} delay={index * 0.06}>
                <div className="group relative h-full bg-ink-900 p-6 transition hover:bg-ink-850 md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-2xl text-white/15 transition group-hover:text-electric-400/40">{step.n}</span>
                    {index < PROCESS.length - 1 && <ArrowRight size={15} className="hidden text-mist-700 xl:block" />}
                  </div>
                  <h3 className="mt-10 text-lg font-medium text-white">{step.title}</h3>
                  <p className="mt-3 text-[12.5px] leading-6 text-mist-500">{step.body}</p>
                  <div className="mt-6 border-t border-white/[0.07] pt-4 text-[10px] uppercase tracking-[0.12em] text-mist-600">{step.deliverable}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* AI SHOWCASE */}
      <section className="section relative overflow-hidden border-t border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/4 top-1/4 h-80 w-80 rounded-full bg-royal-600/10 blur-[100px]" />
        </div>
        <div className="shell grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="eyebrow mb-5">TK Client Intelligence</div>
            <h2 className="display-sm max-w-xl">AI that prepares the decision. People still make it.</h2>
            <p className="mt-6 max-w-lg text-[15px] leading-7 text-mist-400">
              Our lead intelligence engine reads every project assessment, explains its score and identifies what is missing. Drafts are prepared for your team, not sent on their behalf.
            </p>
            <div className="mt-8 space-y-4">
              {[
                { title: "Transparent scoring", body: "Seven weighted dimensions, with a reason for every result. No black-box rejection." },
                { title: "Missing information, surfaced", body: "The system tells the team what it does not know and prepares better discovery questions." },
                { title: "Approval before commitment", body: "Pricing, external messages and commercial decisions remain human actions by default." },
              ].map((item) => (
                <div key={item.title} className="flex gap-3.5">
                  <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-mint-400/25 bg-mint-400/10 text-mint-400"><Check size={12} weight="bold" /></span>
                  <div>
                    <h3 className="text-[13.5px] font-medium text-mist-100">{item.title}</h3>
                    <p className="mt-1 text-[12px] leading-5 text-mist-500">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/services/ai-automation" className="btn btn-primary btn-sm">Explore AI & automation <ArrowRight size={14} /></Link>
              <Link to="/insights/ai-agents-need-boundaries" className="btn btn-secondary btn-sm">Read our position</Link>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <AiPreview />
          </Reveal>
        </div>
      </section>

      {/* PRICING PREVIEW */}
      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-5">
            <SectionHeading title="Clear starting points. No surprise theatre." description="Real ranges, published openly. Every quote is confirmed after discovery and clearly separates third-party costs." />
            <div className="flex flex-col items-end gap-2">
              <CurrencyToggle />
              <span className="font-mono text-[9px] uppercase tracking-[0.13em] text-mist-600">Indicative starting prices</span>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {pricePreviews.map((item, index) => (
              <Reveal key={item.label} delay={index * 0.05}>
                <div className={cn(
                  "flex h-full flex-col rounded-2xl border bg-ink-900 p-6",
                  index === 1 ? "border-electric-400/25 shadow-[0_0_60px_-20px_rgba(77,124,255,0.4)]" : "border-white/[0.08]",
                )}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.035] text-electric-300">
                        {index === 0 ? <ServiceIcon name="code" className="h-4 w-4" /> : index === 1 ? <Sparkle size={16} weight="duotone" /> : <ShieldCheck size={16} weight="duotone" />}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-white">{item.tier.name}</div>
                        <div className="text-[10px] text-mist-500">{item.label}</div>
                      </div>
                    </div>
                    {index === 1 && <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-electric-300">Popular</span>}
                  </div>
                  <div className="mt-6 text-2xl font-semibold tracking-tight text-white">
                    {tierPrice(item.tier, currency)}
                    <span className="ml-1.5 text-[10px] font-normal text-mist-500">{item.tier.suffix ? "" : "starting"}</span>
                  </div>
                  <p className="mt-3 min-h-[48px] text-[12px] leading-6 text-mist-500">{item.note}</p>
                  <ul className="mt-5 space-y-2.5 border-t border-white/[0.07] pt-5">
                    {item.tier.features.slice(0, 4).map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-[11.5px] leading-5 text-mist-400"><Check size={11} weight="bold" className="mt-1 shrink-0 text-mint-400" />{feature}</li>
                    ))}
                  </ul>
                  <Link to="/pricing" className="btn btn-secondary btn-sm mt-6 w-full">See full pricing</Link>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <CurrencyNote currency={currency} />
            <Link to="/start-project" className="text-xs text-electric-300 hover:text-white">Request an enterprise quotation <ArrowRight size={12} className="ml-1 inline" /></Link>
          </div>
        </div>
      </section>

      {/* INSIGHTS */}
      <section className="section border-t border-white/[0.06]">
        <div className="shell">
          <Reveal className="flex flex-wrap items-end justify-between gap-5">
            <SectionHeading title="Perspectives for the people doing the work." description="Practical thinking on AI, engineering and operating model decisions. Written by the team that implements them." />
            <Link to="/insights" className="btn btn-secondary btn-sm">All insights <ArrowRight size={14} /></Link>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {ARTICLES.slice(0, 3).map((article, index) => (
              <Reveal key={article.slug} delay={index * 0.05}>
                <Link to={`/insights/${article.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.015] transition hover:-translate-y-0.5 hover:border-white/[0.16]">
                  <div className={cn("relative h-40 overflow-hidden border-b border-white/[0.06]", index === 0 ? "bg-gradient-to-br from-electric-600/25 via-royal-600/10 to-ink-900" : index === 1 ? "bg-gradient-to-br from-royal-600/20 via-electric-700/10 to-ink-900" : "bg-gradient-to-br from-cyan-500/15 via-electric-600/10 to-ink-900")}>
                    <div className="absolute inset-0 dot-bg opacity-20" />
                    <span className="absolute bottom-4 left-5 font-mono text-[10px] uppercase tracking-[0.18em] text-white/50">0{index + 1} / {article.category}</span>
                    <div className="absolute -bottom-8 right-2 text-[120px] font-semibold leading-none tracking-tighter text-white/[0.05]">{index + 1}</div>
                    <div className="absolute right-4 top-4 h-2 w-2 rounded-full bg-electric-300 shadow-[0_0_14px_4px_rgba(107,147,255,0.4)]" />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-[10px] text-mist-500">
                      <span>{new Date(article.date).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}</span>
                      <span className="h-0.5 w-0.5 rounded-full bg-mist-600" />
                      <span>{article.readTime}</span>
                    </div>
                    <h3 className="mt-3 text-[16px] font-medium leading-snug text-mist-100 transition group-hover:text-white">{article.title}</h3>
                    <p className="mt-2 line-clamp-3 text-[12px] leading-6 text-mist-500">{article.excerpt}</p>
                    <span className="mt-auto flex items-center gap-1.5 pt-5 text-[11px] text-electric-300">Read insight <ArrowRight size={12} className="transition group-hover:translate-x-0.5" /></span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
