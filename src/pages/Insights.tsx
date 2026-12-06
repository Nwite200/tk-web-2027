import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { Reveal, SectionHeading } from "../components/ui/Reveal";
import { ARTICLES } from "../data/insights";
import { usePageMeta } from "../lib/seo";
import { cn, formatDate } from "../lib/utils";

const CATEGORIES = ["All", "AI & Automation", "Strategy", "Engineering", "Operations"] as const;

export function InsightsPage() {
  usePageMeta("Insights", "Practical perspectives on AI, software engineering, automation and technology strategy from TK Software Solutions.");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const featured = ARTICLES[0];
  const articles = useMemo(() => ARTICLES.filter((a) => category === "All" || a.category === category), [category]);

  return (
    <>
      <PageHero
        eyebrow="Insights"
        title={<>Practical thinking for <span className="gradient-text">consequential decisions</span>.</>}
        description="No generic trend pieces. We write about the engineering, governance and operating model questions we encounter in real delivery work."
        actions={<Link to="/contact" className="btn btn-secondary">Suggest a topic</Link>}
        meta={[
          { label: "Focus", value: "AI, engineering, strategy, operations" },
          { label: "Written by", value: "The TK practice team" },
          { label: "Frequency", value: "Monthly, when there is something useful to say" },
        ]}
      />

      <section className="border-t border-white/[0.06] pb-16 pt-12 md:pb-24">
        <div className="shell">
          <Reveal>
            <Link to={`/insights/${featured.slug}`} className="group grid overflow-hidden rounded-[28px] border border-white/[0.1] bg-ink-880 transition hover:border-white/[0.18] lg:grid-cols-[1.05fr_1fr]">
              <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden bg-gradient-to-br from-electric-600/25 via-royal-600/10 to-ink-900 p-7 md:p-10">
                <div className="absolute inset-0 dot-bg opacity-20" />
                <div className="absolute -right-24 -bottom-24 h-72 w-72 rounded-full border border-white/10 bg-white/[0.03]" />
                <div className="relative flex items-center justify-between">
                  <span className="chip border-electric-400/30 bg-electric-500/10 text-electric-300">Featured</span>
                  <span className="font-mono text-[10px] text-mist-400">{featured.readTime}</span>
                </div>
                <div className="relative">
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-electric-300/80">{featured.category}</div>
                  <h2 className="mt-4 max-w-lg text-2xl font-medium leading-tight text-white md:text-3xl">{featured.title}</h2>
                </div>
                <div className="relative flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-mist-400">
                  <span>{formatDate(featured.date, { month: "long", year: "numeric" })}</span>
                  <span className="flex items-center gap-1.5 text-white/70 transition group-hover:gap-2.5">Read <ArrowUpRight size={14} /></span>
                </div>
              </div>
              <div className="flex flex-col justify-center p-7 md:p-10">
                <p className="text-[14px] leading-7 text-mist-400">{featured.excerpt}</p>
                <div className="mt-7 space-y-2.5">
                  {featured.takeaways.slice(0, 3).map((takeaway) => (
                    <div key={takeaway} className="flex items-start gap-2.5 text-[12px] leading-5 text-mist-300">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-electric-400" />
                      {takeaway}
                    </div>
                  ))}
                </div>
                <div className="mt-8 flex items-center gap-3 border-t border-white/[0.07] pt-5">
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-medium text-mist-300">TK</span>
                  <div>
                    <div className="text-[11px] text-mist-200">{featured.author}</div>
                    <div className="text-[10px] text-mist-500">{featured.authorRole}</div>
                  </div>
                </div>
              </div>
            </Link>
          </Reveal>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-[11px] transition",
                    category === item ? "border-electric-400/35 bg-electric-500/10 text-white" : "border-white/10 bg-white/[0.02] text-mist-400 hover:text-white",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mist-600">{articles.length} articles</span>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {articles.map((article, index) => (
              <Reveal key={article.slug} delay={Math.min(index * 0.04, 0.15)}>
                <Link to={`/insights/${article.slug}`} className="group flex h-full flex-col rounded-[22px] border border-white/[0.08] bg-white/[0.015] p-5 transition hover:-translate-y-0.5 hover:border-white/[0.16] hover:bg-white/[0.03]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-electric-300/80">{article.category}</span>
                    <span className="font-mono text-[9px] text-mist-600">{article.readTime}</span>
                  </div>
                  <h2 className="mt-6 text-[17px] font-medium leading-snug text-mist-100">{article.title}</h2>
                  <p className="mt-3 line-clamp-3 text-[12px] leading-6 text-mist-500">{article.excerpt}</p>
                  <div className="mt-auto flex items-center justify-between border-t border-white/[0.07] pt-5 text-[10.5px] text-mist-500">
                    <span>{formatDate(article.date)}</span>
                    <span className="flex items-center gap-1 text-electric-300 transition group-hover:gap-2">Read <ArrowRight size={11} /></span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
          {articles.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-white/10 p-12 text-center text-sm text-mist-500">No articles in this category yet. The next briefing will be published soon.</div>
          )}
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-14">
        <div className="shell flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <SectionHeading title="A useful monthly briefing." description="One considered email on AI, systems and operating decisions. No daily noise, no repurposed press releases." />
          <Link to="/contact" className="btn btn-secondary shrink-0">Request the briefing</Link>
        </div>
      </section>

      <CtaBand title="Need this applied to your business?" description="An article can frame a question. A short conversation can tell you whether the question matters in your context." />
    </>
  );
}
