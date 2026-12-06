import { Link } from "react-router-dom";
import { ArrowLeft } from "@phosphor-icons/react";
import { usePageMeta } from "../lib/seo";
import { Logo } from "../components/brand/Logo";

export function NotFoundPage() {
  usePageMeta("Page not found", "The page you are looking for could not be found.");
  return (
    <section className="relative flex min-h-[85vh] items-center overflow-hidden pt-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="hero-tiles opacity-40" />
        <div className="absolute left-1/3 top-1/3 h-80 w-80 rounded-full bg-electric-600/10 blur-[100px]" />
      </div>
      <div className="shell relative text-center">
        <div className="mx-auto mb-8 w-fit"><Logo /></div>
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-electric-300">Error 404</div>
        <h1 className="display-sm mx-auto mt-5 max-w-2xl">This page is not part of the current operating picture.</h1>
        <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-mist-400">
          The link may be outdated or the page may have moved. The rest of the site is working normally.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary"><ArrowLeft size={15} /> Back to home</Link>
          <Link to="/contact" className="btn btn-secondary">Contact the team</Link>
        </div>
      </div>
    </section>
  );
}
