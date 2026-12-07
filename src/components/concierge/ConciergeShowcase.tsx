import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ChatCircleDots,
  Check,
  CheckCircle,
  FileText,
  ShieldCheck,
  Sparkle,
  Target,
  User,
} from "@phosphor-icons/react";
import { cn } from "../../lib/utils";

const STEPS = [
  {
    key: "understand",
    label: "Understand",
    detail: "The visitor describes a real operating problem.",
    icon: ChatCircleDots,
  },
  {
    key: "qualify",
    label: "Qualify",
    detail: "The evidence is scored, explained and kept visible.",
    icon: Target,
  },
  {
    key: "route",
    label: "Route",
    detail: "A human reviews the lead, handover or proposal.",
    icon: FileText,
  },
];

const VISITOR_MESSAGE =
  "I manage stock across two shops and a warehouse using spreadsheets. We oversell and spend hours reconciling every day.";

function TypingLine({ text, reduce }: { text: string; reduce: boolean | null }) {
  const [shown, setShown] = useState(reduce ? text : "");
  useEffect(() => {
    if (reduce) {
      setShown(text);
      return;
    }
    setShown("");
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      setShown(text.slice(0, index));
      if (index >= text.length) window.clearInterval(timer);
    }, 34);
    return () => window.clearInterval(timer);
  }, [text, reduce]);
  return (
    <span>
      {shown}
      {shown.length < text.length && !reduce && <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-electric-300 align-middle" />}
    </span>
  );
}

function Orbit() {
  return (
    <div className="relative mx-auto grid h-14 w-14 place-items-center" aria-hidden="true">
      <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(77,124,255,0.22),transparent_65%)] blur-md" />
      <span className="absolute inset-1 animate-[spin_14s_linear_infinite] rounded-full border border-electric-300/25" />
      <span className="absolute inset-2.5 animate-[spin_9s_linear_infinite_reverse] rounded-full border border-royal-300/25" />
      <span className="absolute left-1/2 top-0 h-1 w-1 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_10px_3px_rgba(85,201,255,0.35)]" />
      <img src="/images/concierge-avatar.jpg" alt="" className="relative h-8 w-8 rounded-full border border-white/20 object-cover" />
      <span className="absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full border-2 border-[#080726] bg-gradient-to-br from-royal-400 to-electric-500 text-white"><Sparkle size={8} weight="fill" /></span>
    </div>
  );
}

export function ConciergeShowcase() {
  const container = useRef<HTMLDivElement>(null);
  const inView = useInView(container, { amount: 0.25 });
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyReady, setReplyReady] = useState(Boolean(reduce));

  useEffect(() => {
    if (!inView || reduce || paused) return;
    const timer = window.setTimeout(() => setActive((current) => (current + 1) % STEPS.length), 6800);
    return () => window.clearTimeout(timer);
  }, [active, inView, paused, reduce]);

  useEffect(() => {
    if (active !== 0) {
      setReplyReady(true);
      return;
    }
    if (reduce) {
      setReplyReady(true);
      return;
    }
    setReplyReady(false);
    const timer = window.setTimeout(() => setReplyReady(true), VISITOR_MESSAGE.length * 34 + 450);
    return () => window.clearTimeout(timer);
  }, [active, reduce]);

  return (
    <div
      ref={container}
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="pointer-events-none absolute -inset-6 rounded-[38px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(73,104,255,0.18),transparent_60%)] blur-2xl" />
      <div className="relative overflow-hidden rounded-[26px] border border-white/[0.13] bg-[#080726]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_45px_110px_-40px_rgba(0,0,0,0.95)]">
        <div className="pointer-events-none absolute inset-0 dot-bg opacity-[0.12]" />
        <div className="pointer-events-none absolute inset-x-20 top-0 h-px bg-gradient-to-r from-transparent via-electric-300/60 to-transparent" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-royal-600/15 blur-[80px]" />

        <div className="relative px-4 pt-5 md:px-6">
          <Orbit />
          <div className="mt-2 text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.09] bg-white/[0.03] px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.15em] text-mist-400"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /> TK AI Concierge · product preview</div>
          </div>

          <div className="relative mt-5">
            <div className="grid grid-cols-3 gap-1 rounded-2xl border border-white/[0.07] bg-[#050419]/70 p-1.5" role="tablist" aria-label="TK AI Concierge product preview steps">
              {STEPS.map((step, index) => (
                <button
                  key={step.key}
                  type="button"
                  onClick={() => setActive(index)}
                  role="tab"
                  aria-selected={active === index}
                  aria-controls={`concierge-panel-${step.key}`}
                  className={cn(
                    "group relative rounded-xl px-2 py-2.5 text-center transition duration-200 active:translate-y-[1px] sm:px-3",
                    active === index ? "bg-white/[0.065] text-white" : "text-mist-500 hover:bg-white/[0.03] hover:text-mist-200",
                  )}
                >
                  <span className={cn("mx-auto grid h-8 w-8 place-items-center rounded-full border transition-colors", active === index ? "border-electric-400/35 bg-electric-500/15 text-electric-300" : "border-white/[0.08] bg-white/[0.025] text-mist-500")}>
                    <step.icon size={15} weight={active === index ? "duotone" : "regular"} />
                  </span>
                  <span className="mt-1.5 block text-[9px] font-medium sm:text-[10px]">{step.label}</span>
                  <span className="mt-0.5 hidden text-[7.5px] leading-3 text-mist-600 sm:block">{step.detail}</span>
                </button>
              ))}
            </div>
            <div className="mx-4 mt-2 h-px overflow-hidden bg-white/[0.07]">
              <div
                key={active}
                className="h-full bg-gradient-to-r from-electric-500 via-cyan-300 to-royal-400 shadow-[0_0_12px_rgba(107,147,255,0.8)]"
                style={{
                  width: reduce ? "100%" : undefined,
                  animation: reduce ? undefined : "concierge-progress 6.8s linear forwards",
                  animationPlayState: paused || !inView ? "paused" : "running",
                }}
              />
            </div>
          </div>
        </div>

        <div className="relative h-[390px] px-4 pb-4 pt-4 md:h-[400px] md:px-6 md:pt-5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={STEPS[active].key}
              id={`concierge-panel-${STEPS[active].key}`}
              role="tabpanel"
              initial={reduce ? false : { opacity: 0, y: 12, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduce ? undefined : { opacity: 0, y: -8, filter: "blur(3px)" }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              {active === 0 && (
                <div className="flex h-full flex-col">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <div className="flex items-center gap-2 border-b border-white/[0.06] pb-2.5">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-white/[0.06] text-mist-400"><User size={11} /></span>
                      <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-mist-500">Visitor · retail operations</span>
                      <span className="ml-auto h-1.5 w-1.5 rounded-full bg-mint-400" />
                    </div>
                    <div className="mt-3 max-w-[92%] rounded-xl rounded-tl-sm bg-white/[0.055] px-3 py-2.5 text-[10px] leading-5 text-mist-200">
                      <TypingLine text={VISITOR_MESSAGE} reduce={reduce} />
                    </div>
                    <div className={cn("mt-3 flex items-center gap-1.5 pl-1 transition-opacity duration-500", replyReady ? "opacity-100" : "opacity-40")}>
                      <img src="/images/concierge-avatar.jpg" alt="" className="h-5 w-5 rounded-full border border-white/15 object-cover" />
                      <span className="text-[8.5px] text-mist-500">TK AI Concierge {replyReady ? "is responding" : "is typing"}</span>
                      <span className="flex gap-0.5">
                        {[0, 1, 2].map((dot) => <span key={dot} className="h-1 w-1 animate-pulse rounded-full bg-electric-300/80" style={{ animationDelay: `${dot * 120}ms` }} />)}
                      </span>
                    </div>
                  </div>
                  <div className={cn("mt-2.5 rounded-xl border border-electric-400/20 bg-gradient-to-br from-electric-600/[0.10] to-royal-600/[0.05] p-3.5 transition-all duration-700", replyReady ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}>
                    <div className="flex items-center gap-2"><span className="grid h-6 w-6 place-items-center rounded-full border border-electric-400/25 bg-electric-500/15 text-electric-300"><Sparkle size={11} weight="fill" /></span><span className="text-[10px] font-medium text-white">Custom software engineering</span><span className="ml-auto rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-1.5 py-0.5 font-mono text-[7px] text-amber-400">Discovery next</span></div>
                    <p className="mt-2 text-[9.5px] leading-5 text-mist-400">You described one stock problem across two shops and a warehouse. The first phase should establish one inventory record, an exception queue and a clear ownership model. How do you currently reconcile stock today?</p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5"><span className="rounded-full border border-white/[0.08] px-2 py-1 text-[8px] text-mist-500">Approved source · Custom Software</span><span className="rounded-full border border-white/[0.08] px-2 py-1 text-[8px] text-mist-500">Retail & E-commerce</span></div>
                  </div>
                  <div className="mt-auto flex items-center gap-2 pt-3"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" /><span className="text-[8.5px] text-mist-500">Grounded in the approved knowledge base · no invented facts</span></div>
                </div>
              )}

              {active === 1 && (
                <div className="flex h-full flex-col">
                  <div className="grid flex-1 gap-2.5 sm:grid-cols-[150px_1fr]">
                    <div className="flex flex-col items-center justify-center rounded-xl border border-royal-400/20 bg-gradient-to-b from-royal-600/[0.13] to-transparent p-4">
                      <div className="relative grid h-24 w-24 place-items-center">
                        <svg viewBox="0 0 96 96" className="absolute inset-0 -rotate-90">
                          <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="4.5" />
                          <motion.circle cx="48" cy="48" r="40" fill="none" stroke="url(#showcase-score)" strokeWidth="4.5" strokeLinecap="round" strokeDasharray="251.3" initial={{ strokeDashoffset: reduce ? 251.3 * 0.19 : 251.3 }} animate={{ strokeDashoffset: 251.3 * 0.19 }} transition={{ duration: reduce ? 0 : 1.3, ease: [0.16, 1, 0.3, 1] }} />
                          <defs><linearGradient id="showcase-score" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#5b8dff" /><stop offset="100%" stopColor="#a78bfa" /></linearGradient></defs>
                        </svg>
                        <div className="text-center"><div className="text-xl font-semibold text-white">81</div><div className="font-mono text-[7px] uppercase tracking-[0.1em] text-mist-500">Score</div></div>
                      </div>
                      <div className="mt-2 rounded-full border border-mint-400/25 bg-mint-400/10 px-2 py-1 text-[8px] font-medium text-mint-400">Priority opportunity</div>
                      <div className="mt-1 font-mono text-[7px] uppercase tracking-[0.08em] text-mist-600">Not automatically rejected</div>
                    </div>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <div className="flex items-center justify-between"><span className="text-[10px] font-medium text-mist-200">Transparent scoring</span><span className="font-mono text-[7.5px] text-mist-600">7 dimensions</span></div>
                      <div className="mt-3 space-y-2.5">
                        {[
                          ["Problem clarity", 94, "bg-mint-400"],
                          ["Budget alignment", 88, "bg-cyan-400"],
                          ["Timeline", 82, "bg-electric-400"],
                          ["Business fit", 79, "bg-royal-400"],
                          ["Decision authority", 58, "bg-amber-400"],
                        ].map(([label, value, tone], index) => (
                          <div key={label as string}>
                            <div className="flex items-center justify-between text-[8.5px]"><span className="text-mist-500">{label}</span><span className="font-mono text-mist-300">{value}</span></div>
                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.07]"><motion.div className={`h-full rounded-full ${tone}`} initial={{ width: reduce ? `${value}%` : 0 }} animate={{ width: `${value}%` }} transition={{ duration: reduce ? 0 : 0.85, delay: reduce ? 0 : 0.15 + index * 0.08, ease: [0.16, 1, 0.3, 1] }} /></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5"><span className="flex items-center gap-1.5 text-[8.5px] text-mist-500"><ShieldCheck size={11} className="text-mint-400" /> Missing information surfaced</span><span className="text-[8px] text-amber-400">Decision authority unconfirmed</span></div>
                </div>
              )}

              {active === 2 && (
                <div className="flex h-full flex-col">
                  <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                      <div className="flex items-center justify-between"><span className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Lead captured</span><CheckCircle size={13} className="text-mint-400" /></div>
                      <div className="mt-3 text-[11px] font-medium text-white">Lumen Retail</div>
                      <div className="mt-0.5 text-[8.5px] text-mist-500">Custom software · retail operations</div>
                      <div className="mt-3 space-y-1.5 border-t border-white/[0.06] pt-2.5">
                        <div className="flex justify-between text-[8.5px]"><span className="text-mist-600">Reference</span><span className="font-mono text-mist-300">TK-2026-8F2K</span></div>
                        <div className="flex justify-between text-[8.5px]"><span className="text-mist-600">Owner</span><span className="text-mist-300">Sales queue</span></div>
                        <div className="flex justify-between text-[8.5px]"><span className="text-mist-600">Follow-up</span><span className="text-mist-300">Within one business day</span></div>
                      </div>
                    </div>
                    <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.045] p-3.5">
                      <div className="flex items-center justify-between"><span className="font-mono text-[8px] uppercase tracking-[0.1em] text-amber-400">Human approval</span><span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[7px] text-amber-400">Pending</span></div>
                      <div className="mt-2 text-[10px] font-medium text-mist-100">Proposal draft · TK-P-2026-052</div>
                      <div className="mt-1 text-[8.5px] leading-4 text-mist-500">Scope and amount are prepared for review. No external message, price change or commitment is sent automatically.</div>
                      <div className="mt-3 rounded-lg border border-white/[0.07] bg-ink-950/40 p-2">
                        <div className="flex justify-between text-[8.5px]"><span className="text-mist-600">Proposed</span><span className="font-mono text-mist-100">₦5,250,000</span></div>
                        <div className="mt-1 flex justify-between text-[8.5px]"><span className="text-mist-600">Reviewer</span><span className="text-mist-300">Owner</span></div>
                      </div>
                      <div className="mt-2 flex items-center gap-2"><button type="button" tabIndex={-1} className="flex-1 rounded-md border border-mint-400/25 bg-mint-400/10 py-1.5 text-[8px] text-mint-400">Approve</button><button type="button" tabIndex={-1} className="flex-1 rounded-md border border-white/[0.08] py-1.5 text-[8px] text-mist-400">Review</button></div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-[8.5px] text-mist-500"><Check size={10} weight="bold" className="text-mint-400" /> Human decides before anything leaves the platform</span>
                    <ArrowRight size={12} className="text-mist-600" />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] px-4 py-2.5 md:px-6">
          <span className="flex items-center gap-1.5 text-[8px] text-mist-600"><span className="h-1 w-1 rounded-full bg-electric-400" /> {paused ? "Preview paused while you explore" : "Auto-cycling product preview"}</span>
          <span className="flex items-center gap-3 text-[8px] text-mist-600"><span>Approved knowledge only</span><span className="hidden sm:inline">·</span><span className="hidden sm:inline">Human-in-the-loop</span></span>
        </div>
      </div>
      <style>{`@keyframes concierge-progress { from { width: 0%; } to { width: 100%; } }`}</style>
    </div>
  );
}
