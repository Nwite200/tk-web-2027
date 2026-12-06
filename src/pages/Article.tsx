import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle, Quotes } from "@phosphor-icons/react";
import { CtaBand, PageHero } from "../components/ui/PageHero";
import { ARTICLES, getArticle } from "../data/insights";
import { usePageMeta } from "../lib/seo";
import { formatDate } from "../lib/utils";
import { NotFoundPage } from "./NotFound";

export function ArticlePage() {
  const { slug } = useParams();
  const article = slug ? getArticle(slug) : undefined;
  usePageMeta(article?.title ?? "Insight", article?.excerpt);
  if (!article) return <NotFoundPage />;
  const related = ARTICLES.filter((item) => item.slug !== article.slug).slice(0, 2);

  return (
    <>
      <PageHero
        eyebrow={article.category}
        title={article.title}
        description={article.excerpt}
        actions={<Link to="/insights" className="btn btn-secondary"><ArrowLeft size={14} /> All insights</Link>}
        meta={[
          { label: "Published", value: formatDate(article.date, { day: "numeric", month: "long", year: "numeric" }) },
          { label: "Reading time", value: article.readTime },
          { label: "Author", value: `${article.author} · ${article.authorRole}` },
        ]}
      />

      <section className="border-t border-white/[0.06] py-14 md:py-20">
        <div className="shell grid gap-14 lg:grid-cols-[minmax(0,720px)_1fr] lg:justify-center">
          <article className="min-w-0">
            <div className="space-y-6">
              {article.blocks.map((block, index) => {
                if (block.type === "h2") return <h2 key={index} className="!mt-12 text-xl font-semibold tracking-tight text-white md:text-2xl">{block.text}</h2>;
                if (block.type === "p") return <p key={index} className="text-[14.5px] leading-8 text-mist-300">{block.text}</p>;
                if (block.type === "list") return (
                  <ul key={index} className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                    {block.items?.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-[13px] leading-6 text-mist-300">
                        <CheckCircle size={15} className="mt-0.5 shrink-0 text-electric-300" weight="duotone" />
                        {item}
                      </li>
                    ))}
                  </ul>
                );
                return (
                  <blockquote key={index} className="relative my-8 overflow-hidden rounded-2xl border border-electric-400/20 bg-gradient-to-br from-electric-600/[0.10] to-royal-600/[0.05] p-6 md:p-8">
                    <Quotes size={22} className="text-electric-400/60" weight="fill" />
                    <p className="mt-3 text-[16px] font-medium leading-7 text-mist-100 md:text-lg md:leading-8">{block.text}</p>
                  </blockquote>
                );
              })}
            </div>

            <div className="mt-12 rounded-2xl border border-white/[0.09] bg-ink-880 p-6">
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-electric-300">Key takeaways</div>
              <ul className="mt-4 space-y-3">
                {article.takeaways.map((takeaway) => (
                  <li key={takeaway} className="flex items-start gap-2.5 text-[13px] leading-6 text-mist-300">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-electric-400" />
                    {takeaway}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-white/[0.07] pt-6 text-[11px] text-mist-500 sm:flex-row sm:items-center">
              <div>Written by <span className="text-mist-300">{article.author}</span> · {article.authorRole}</div>
              <Link to="/insights" className="text-electric-300 hover:text-white">Back to all insights</Link>
            </div>
          </article>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-2xl border border-white/[0.08] bg-ink-880 p-5">
              <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-mist-500">In this article</div>
              <ul className="mt-4 space-y-2.5">
                {article.blocks.filter((b) => b.type === "h2").map((block) => (
                  <li key={block.text} className="text-[11.5px] leading-5 text-mist-400">{block.text}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-electric-400/20 bg-gradient-to-b from-electric-600/[0.10] to-ink-900 p-5">
              <div className="text-[13px] font-medium text-white">Applying this in your organisation?</div>
              <p className="mt-2 text-[11.5px] leading-5 text-mist-400">We can run a focused working session on the decision in front of your team.</p>
              <Link to="/contact" className="btn btn-secondary btn-sm mt-4 w-full">Talk to us <ArrowRight size={12} /></Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-t border-white/[0.06] bg-ink-900/40 py-14">
        <div className="shell">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">Continue reading</h2>
            <Link to="/insights" className="text-xs text-electric-300 hover:text-white">All insights</Link>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {related.map((item) => (
              <Link key={item.slug} to={`/insights/${item.slug}`} className="group rounded-2xl border border-white/[0.08] bg-ink-900 p-5 transition hover:border-white/[0.16]">
                <div className="font-mono text-[9px] uppercase tracking-[0.15em] text-electric-300/80">{item.category}</div>
                <h3 className="mt-3 text-[15px] font-medium leading-snug text-mist-100">{item.title}</h3>
                <p className="mt-2 line-clamp-2 text-[11.5px] leading-5 text-mist-500">{item.excerpt}</p>
                <span className="mt-4 flex items-center gap-1.5 text-[11px] text-mist-400 transition group-hover:gap-2.5 group-hover:text-white">Read insight <ArrowRight size={11} /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title="Bring the question, not a brief." description="A discovery conversation is often the fastest way to find out whether an idea is worth pursuing. No obligation." />
    </>
  );
}
