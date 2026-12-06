import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { ServiceIcon } from "../components/ui/ServiceIcon";
import { INDUSTRIES } from "../data/industries";
import { usePageMeta } from "../lib/seo";
import { cn } from "../lib/utils";

export function IndustriesPage() {
  usePageMeta("Industries", "Sector-specific software and automation for real estate, retail, laundry, education and professional services.");
  return (
    <>
      <PageHero
        eyebrow="Industries"
        title={<>Sector context, then <span className="gradient-text">sensible systems</span>.</>}
        description="The operating reality of a property business is not the same as a school or a retailer. We start with the sector's constraints, then design systems that remove the friction that matters most."
        actions={<Link to="/start-project" className="btn btn-primary">Start a Project <ArrowRight size={15} weight="bold" /></Link>}
        meta={[
          { label: "Focus sectors", value: "5 published solutions" },
          { label: "Approach", value: "Sector patterns, custom scope" },
          { label: "Delivery", value: "Configured to your operation" },
        ]}
      />

      <section className="section border-t border-white/[0.06]">
        <div className="shell">
          <div className="space-y-4">
            {INDUSTRIES.map((industry, index) => (
              <Reveal key={industry.slug} delay={Math.min(index * 0.04, 0.16)}>
                <Link to={`/industries/${industry.slug}`} className="group grid gap-6 rounded-[24px] border border-white/[0.08] bg-white/[0.015] p-6 transition hover:border-white/[0.16] hover:bg-white/[0.03] md:grid-cols-[80px_1fr_auto] md:items-center md:p-8">
                  <div className="flex items-center gap-4 md:block">
                    <span className={cn("grid h-14 w-14 place-items-center rounded-2xl border", index % 2 === 0 ? "border-electric-400/20 bg-electric-500/[0.08] text-electric-300" : "border-royal-400/20 bg-royal-500/[0.08] text-royal-400")}>
                      <ServiceIcon name={industry.icon} className="h-6 w-6" />
                    </span>
                    <span className="font-mono text-[10px] text-mist-600 md:mt-3 md:block">0{index + 1}</span>
                  </div>
                  <div>
                    <h2 className="text-xl font-medium text-white">{industry.name}</h2>
                    <p className="mt-1 text-[12px] text-electric-300/90">{industry.tagline}</p>
                    <p className="mt-3 max-w-2xl text-[12.5px] leading-6 text-mist-500">{industry.summary}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {industry.modules.slice(0, 4).map((module) => <span key={module} className="chip text-[9.5px]">{module}</span>)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-mist-400 transition group-hover:text-white">
                    Explore sector <ArrowUpRight size={15} />
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-white/[0.06] bg-ink-900/40">
        <div className="shell">
          <Reveal>
            <SectionHeading title="Different sectors. Same engineering discipline." description="Whatever the setting, the foundation is consistent: a clear process, reliable records, appropriate access and a team able to operate the result." />
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: "Workflow clarity", body: "Every stage has an owner, a state and a next action. Exceptions are visible rather than hidden in chat." },
              { title: "Trusted records", body: "One authoritative record for customers, stock, fees or properties, with audit history where it matters." },
              { title: "Useful reporting", body: "Leadership sees the measures that support decisions, not a data dump that nobody opens." },
              { title: "Adoption support", body: "Training, documentation and a support path so the system survives the launch week." },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05}>
                <div className="h-full rounded-2xl border border-white/[0.08] bg-ink-900 p-5">
                  <Check size={17} className="text-mint-400" weight="bold" />
                  <h3 className="mt-5 text-[13.5px] font-medium text-white">{item.title}</h3>
                  <p className="mt-2 text-[11.5px] leading-6 text-mist-500">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="Your sector is not on the list?" description="The catalogue is a starting point, not a boundary. If the operating problem is real, we will assess whether our capability fits it." />
    </>
  );
}
