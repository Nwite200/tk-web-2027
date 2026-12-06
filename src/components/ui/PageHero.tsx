import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, EnvelopeSimple } from "@phosphor-icons/react";
import { cn } from "../../lib/utils";

export function PageHero({
  eyebrow,
  title,
  description,
  actions,
  children,
  meta,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
  meta?: { label: string; value: string }[];
  className?: string;
}) {
  return (
    <section className={cn("relative overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40", className)}>
      <div className="pointer-events-none absolute inset-0">
        <div className="hero-tiles opacity-50" />
        <div className="absolute -left-40 top-10 h-[420px] w-[420px] rounded-full bg-electric-600/20 blur-[120px]" />
        <div className="absolute -right-32 top-32 h-[380px] w-[380px] rounded-full bg-royal-600/15 blur-[120px]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
      </div>
      <div className="shell relative">
        <div className="max-w-4xl">
          {eyebrow && <div className="eyebrow mb-5">{eyebrow}</div>}
          <h1 className="display-sm text-mist-50">{title}</h1>
          {description && <p className="mt-6 max-w-[64ch] text-base leading-7 text-mist-400 md:text-lg md:leading-8">{description}</p>}
          {actions && <div className="mt-9 flex flex-wrap items-center gap-3">{actions}</div>}
          {meta && (
            <div className="mt-10 flex flex-wrap gap-x-10 gap-y-4 border-t border-white/[0.07] pt-6">
              {meta.map((item) => (
                <div key={item.label}>
                  <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-mist-500">{item.label}</div>
                  <div className="mt-1.5 text-sm text-mist-200">{item.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

export function PrimaryLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={cn("btn btn-primary", className)}>
      {children}
      <ArrowRight size={16} weight="bold" />
    </Link>
  );
}

export function SecondaryLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={cn("btn btn-secondary", className)}>
      {children}
    </Link>
  );
}

export function CtaBand({
  title = "Bring us the problem. We will help you find the sensible path.",
  description = "Tell us what is slowing the business down. We will respond with a clear view of whether we can help, what the first step looks like and what it may cost.",
  primaryLabel = "Start a Project",
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
}) {
  return (
    <section className="shell py-16 md:py-24">
      <div className="relative overflow-hidden rounded-[2rem] border border-electric-400/20 bg-ink-850 px-6 py-14 text-center md:px-16 md:py-20">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 dot-bg opacity-30" />
          <div className="absolute -left-20 -top-24 h-80 w-80 rounded-full bg-electric-600/30 blur-[100px]" />
          <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-royal-600/25 blur-[110px]" />
          <div className="absolute inset-x-10 top-0 h-px glow-line" />
        </div>
        <div className="relative mx-auto max-w-3xl">
          <div className="mx-auto mb-6 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-electric-300">
            <span className="h-2 w-2 animate-pulse-soft rounded-full bg-electric-400 shadow-[0_0_16px_4px_rgba(107,147,255,0.5)]" />
          </div>
          <h2 className="display-sm text-white">{title}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-7 text-mist-400">{description}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <PrimaryLink to="/start-project">{primaryLabel}</PrimaryLink>
            <Link to="/contact" className="btn btn-secondary">
              <EnvelopeSimple size={16} />
              Ask a question
            </Link>
          </div>
          <p className="mt-5 text-xs text-mist-500">No obligation. We reply within one business day.</p>
        </div>
      </div>
    </section>
  );
}

export function ExternalArrow({ size = 14 }: { size?: number }) {
  return <ArrowUpRight size={size} weight="bold" aria-hidden="true" />;
}
