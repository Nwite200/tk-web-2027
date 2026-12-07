import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowClockwise,
  ArrowRight,
  ArrowUpRight,
  ChatCircleDots,
  CheckCircle,
  Minus,
  PaperPlaneTilt,
  ShieldCheck,
  Sparkle,
  ThumbsDown,
  ThumbsUp,
  X,
} from "@phosphor-icons/react";
import { useDb, ensureConciergeConversation, appendConciergeMessage, updateConciergeFacts, setConciergeFeedback, resetConciergeConversation, getDbSnapshot } from "../../lib/store";
import { conciergeGreetingForPage, generateConciergeReply, teamAvailability } from "../../lib/concierge/engine";
import { ConciergeFormTurn } from "./ConciergeForms";
import type { ConciergeAction, ConciergeConversation } from "../../lib/types";
import { cn, randomId } from "../../lib/utils";

const SUPPRESSED_GREETING_PATHS = ["/start-project", "/contact", "/privacy", "/terms"];

function sessionValue(key: string, factory: () => string): string {
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const value = factory();
    sessionStorage.setItem(key, value);
    return value;
  } catch {
    return factory();
  }
}

function ConciergeMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative block h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-electric-400/80 via-royal-500/60 to-cyan-300/50 p-[1.5px] shadow-[0_5px_22px_-6px_rgba(92,121,255,0.9)]", className)} title="Synthetic AI persona">
      <img src="/images/concierge-avatar.jpg" alt="" className="h-full w-full rounded-full object-cover" />
      <span className="absolute inset-0 rounded-full border border-white/25" aria-hidden="true" />
      <span className="absolute bottom-0 left-0 grid h-3 w-3 place-items-center rounded-full border border-[#080726] bg-gradient-to-br from-royal-400 to-electric-500 text-white">
        <Sparkle size={6} weight="fill" />
      </span>
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080726] bg-mint-400" />
    </span>
  );
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1" aria-label="AI Concierge is typing">
      {[0, 1, 2].map((index) => (
        <span key={index} className="h-1.5 w-1.5 animate-pulse rounded-full bg-electric-300/80" style={{ animationDelay: `${index * 140}ms` }} />
      ))}
    </span>
  );
}

function actionLabel(action: ConciergeAction): string {
  if (action === "lead-capture") return "Share details with the team";
  if (action === "human-handover") return "Request a human handover";
  if (action === "support") return "Create a support request";
  if (action === "schedule") return "Share a preferred time";
  return "Continue";
}

export function ConciergeWidget() {
  const db = useDb();
  const location = useLocation();
  const config = db.concierge;
  const [open, setOpen] = useState(false);
  const [greetingVisible, setGreetingVisible] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(() => {
    try { return sessionStorage.getItem("tk.concierge.active.v1"); } catch { return null; }
  });
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [activeForm, setActiveForm] = useState<ConciergeAction>(null);
  const [sendError, setSendError] = useState("");
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem("tk.concierge.dismissed.v1") === "1"; } catch { return false; }
  });
  const messagesEnd = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sessionId = useMemo(() => sessionValue("tk.concierge.session.v1", () => randomId("sess_")), []);
  const visitorRef = useMemo(() => sessionValue("tk.concierge.visitor.v1", () => `Visitor ${randomId("v_").slice(2, 6).toUpperCase()}`), []);
  const conversation = db.conversations.find((item) => item.id === conversationId);
  const availability = teamAvailability(config);
  const suppressed = SUPPRESSED_GREETING_PATHS.some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`));
  const pageGreeting = conciergeGreetingForPage(location.pathname, db.knowledge);
  const greetingText = pageGreeting.startsWith("Welcome to TK Software Solutions. I am TK AI Concierge") ? config.greeting : pageGreeting;

  useEffect(() => {
    if (!config.enabled || open || dismissed) return;
    try {
      if (sessionStorage.getItem("tk.concierge.greeted.v1") === "1") return;
    } catch {
      // Carry on with the greeting if storage is unavailable.
    }
    if (suppressed) return;
    const timer = window.setTimeout(() => {
      setGreetingVisible(true);
      try { sessionStorage.setItem("tk.concierge.greeted.v1", "1"); } catch {}
    }, Math.max(0, config.greetingDelaySeconds) * 1000);
    return () => window.clearTimeout(timer);
  }, [config.enabled, config.greetingDelaySeconds, dismissed, open, suppressed]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    if (window.matchMedia("(max-width: 639px)").matches) document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    messagesEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [open, conversation?.messages.length, typing]);

  useEffect(() => {
    if (!open || !conversation || conversation.facts.page === location.pathname) return;
    updateConciergeFacts(conversation.id, { page: location.pathname });
    // The action intentionally runs only when the route changes while the widget is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  if (!config.enabled) return null;

  const openChat = (focus = true) => {
    setGreetingVisible(false);
    setDismissed(true);
    try {
      sessionStorage.setItem("tk.concierge.dismissed.v1", "1");
      sessionStorage.setItem("tk.concierge.greeted.v1", "1");
    } catch {}
    const active = ensureConciergeConversation(sessionId, visitorRef, location.pathname);
    setConversationId(active.id);
    try { sessionStorage.setItem("tk.concierge.active.v1", active.id); } catch {}
    setOpen(true);
    setActiveForm(null);
    if (focus) window.setTimeout(() => inputRef.current?.focus(), 120);
  };

  const close = () => {
    setOpen(false);
    setGreetingVisible(false);
    setActiveForm(null);
  };

  const dismissGreeting = () => {
    setGreetingVisible(false);
    setDismissed(true);
    try { sessionStorage.setItem("tk.concierge.dismissed.v1", "1"); } catch {}
  };

  const newConversation = () => {
    if (!conversation) return;
    const fresh = resetConciergeConversation(conversation.id);
    if (fresh) {
      setConversationId(fresh.id);
      try { sessionStorage.setItem("tk.concierge.active.v1", fresh.id); } catch {}
      setActiveForm(null);
      setInput("");
      setSendError("");
    }
  };

  const send = async (raw: string) => {
    const message = raw.trim();
    if (!message || typing) return;
    let active = conversation;
    if (!active) {
      active = ensureConciergeConversation(sessionId, visitorRef, location.pathname);
      setConversationId(active.id);
      try { sessionStorage.setItem("tk.concierge.active.v1", active.id); } catch {}
    }
    setSendError("");
    setInput("");
    appendConciergeMessage(active.id, { role: "user", content: message });
    if (active.messages.length >= config.maxMessagesPerConversation) {
      appendConciergeMessage(active.id, {
        role: "assistant",
        content:
          "This conversation has reached its configured limit. I can still help you connect with the team rather than continue without context.",
        action: config.leadCaptureEnabled ? "lead-capture" : config.handoverEnabled ? "human-handover" : null,
        suggestions: ["Talk to the team"],
      });
      return;
    }
    setTyping(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    const latest = getDbSnapshot().conversations.find((item) => item.id === active!.id) ?? active;
    const reply = generateConciergeReply({
      message,
      conversation: latest,
      knowledge: db.knowledge,
      config,
      page: location.pathname,
    });
    updateConciergeFacts(latest.id, reply.factsPatch ?? { page: location.pathname });
    appendConciergeMessage(latest.id, {
      role: "assistant",
      content: reply.content,
      sources: reply.sources,
      suggestions: reply.suggestions,
      action: reply.action ?? null,
      intent: reply.intent,
      lowConfidence: reply.lowConfidence,
    });
    setTyping(false);
  };

  const finishForm = (message: string) => {
    if (!conversation) return;
    setActiveForm(null);
    appendConciergeMessage(conversation.id, {
      role: "assistant",
      content: message,
      suggestions: ["See pricing", "Talk to the team", "That is all"],
      action: null,
    });
  };

  const openForm = (action: ConciergeAction) => {
    setActiveForm(action);
    window.setTimeout(() => document.getElementById("concierge-action-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const current = conversation;
  const lastAssistant = current ? [...current.messages].reverse().find((message) => message.role === "assistant") : undefined;
  const showFeedback = Boolean(current && !current.feedback && current.messages.filter((message) => message.role === "user").length >= 2 && !activeForm);

  return (
    <>
      {!open && (
        <div className="fixed bottom-4 right-4 z-[55] flex flex-col items-end gap-2 sm:bottom-5 sm:right-5">
          {greetingVisible && (
            <div className="animate-rise w-[min(352px,calc(100vw-32px))] overflow-hidden rounded-2xl border border-electric-400/25 bg-[#080726]/98 p-4 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl" role="status" aria-live="polite">
              <div className="flex items-start gap-3">
                <ConciergeMark className="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="text-[11px] font-medium text-white">TK AI Concierge</span><span className="rounded-full border border-electric-400/20 bg-electric-500/10 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-electric-300">AI</span></div>
                  <p className="mt-1 text-[10.5px] leading-5 text-mist-400">{greetingText}</p>
                </div>
                <button type="button" onClick={dismissGreeting} aria-label="Dismiss Concierge greeting" className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-mist-600 hover:bg-white/5 hover:text-white"><X size={12} /></button>
              </div>
              <div className="mt-3 flex items-center gap-2 pl-12">
                <button type="button" onClick={() => openChat()} className="btn btn-primary btn-sm flex-1">Chat now <ArrowRight size={12} /></button>
                <button type="button" onClick={dismissGreeting} className="px-2 text-[9px] text-mist-500 hover:text-mist-200">Maybe later</button>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => openChat()}
            className="group flex items-center gap-2 rounded-full border border-electric-400/30 bg-gradient-to-b from-[#14113d] to-[#0a0825] py-1.5 pl-1.5 pr-4 shadow-[0_18px_50px_-16px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:border-electric-300/50 hover:shadow-[0_18px_50px_-12px_rgba(85,108,255,0.45)] sm:pr-5"
          >
            <ConciergeMark className="h-10 w-10" />
            <span className="hidden text-left sm:block">
              <span className="block text-[10.5px] font-medium text-white">Ask TK AI</span>
              <span className="flex items-center gap-1 text-[8px] text-mist-500"><span className="h-1 w-1 rounded-full bg-mint-400" /> AI · {availability.online ? "Team online" : "Team offline"}</span>
            </span>
            <ChatCircleDots size={16} className="text-electric-300 sm:hidden" />
            <span className="sr-only">Open TK AI Concierge</span>
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[65] flex flex-col bg-[#06051c] sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(690px,calc(100dvh-40px))] sm:w-[420px] sm:overflow-hidden sm:rounded-[24px] sm:border sm:border-white/[0.12] sm:shadow-[0_40px_120px_-24px_rgba(0,0,0,0.95)]">
          <div className="relative shrink-0 border-b border-white/[0.08] bg-[#080726] px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:pt-4">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-electric-300/50 to-transparent" />
            <div className="flex items-center gap-3">
              <ConciergeMark className="h-11 w-11" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-[12px] font-medium text-white">TK AI Concierge</h2>
                  <span className="rounded-full border border-electric-400/20 bg-electric-500/10 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.1em] text-electric-300">AI</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[8.5px] text-mist-500">
                  <span className={cn("h-1.5 w-1.5 rounded-full", availability.online ? "bg-mint-400" : "bg-amber-400")} />
                  {availability.online ? "Team online now" : "Team offline"} · AI persona
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={newConversation} aria-label="Start a new conversation" title="Start a new conversation" className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.08] text-mist-400 transition hover:bg-white/5 hover:text-white"><ArrowClockwise size={13} /></button>
                <button type="button" onClick={close} aria-label="Minimise Concierge" title="Minimise" className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.08] text-mist-400 transition hover:bg-white/5 hover:text-white"><Minus size={13} /></button>
                <button type="button" onClick={close} aria-label="Close Concierge" className="grid h-7 w-7 place-items-center rounded-full border border-white/[0.08] text-mist-400 transition hover:bg-white/5 hover:text-white"><X size={13} /></button>
              </div>
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[8px] text-mist-600"><ShieldCheck size={10} className="text-mint-400" /> Answers are grounded in TK's approved knowledge base. {availability.label}</div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[radial-gradient(circle_at_80%_0%,rgba(54,79,214,0.12),transparent_45%)] px-4 py-4" role="log" aria-live="polite" aria-label="Conversation with TK AI Concierge">
            <div className="space-y-3">
              {current?.messages.map((message) => (
                <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[92%]", message.role === "user" && "items-end")}>
                    <div className={cn(
                      "whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[10.5px] leading-[1.6]",
                      message.role === "user"
                        ? "rounded-br-md bg-gradient-to-br from-electric-600 to-royal-600 text-white shadow-[0_8px_24px_-12px_rgba(88,92,255,0.8)]"
                        : message.role === "system"
                          ? "border border-white/[0.06] bg-white/[0.025] text-[9px] italic text-mist-500"
                          : "rounded-bl-md border border-white/[0.08] bg-white/[0.035] text-mist-200",
                    )}>
                      {message.content}
                    </div>
                    {message.role !== "user" && message.sources && message.sources.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {message.sources.map((source) => (
                          <Link key={`${message.id}-${source.title}`} to={source.url ?? "/"} className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.02] px-2 py-1 text-[8px] text-mist-500 transition hover:text-mist-200">
                            {source.title} <ArrowUpRight size={9} />
                          </Link>
                        ))}
                      </div>
                    )}
                    {message.role === "assistant" && message.action && !activeForm && message.id === lastAssistant?.id && (
                      <button type="button" onClick={() => openForm(message.action ?? null)} className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-electric-400/25 bg-electric-500/[0.08] px-3 py-1.5 text-[9px] text-electric-300 hover:bg-electric-500/[0.14]">
                        {actionLabel(message.action)} <ArrowRight size={10} />
                      </button>
                    )}
                    <div className={cn("mt-1 flex items-center gap-2 font-mono text-[7.5px] text-mist-600", message.role === "user" && "justify-end")}>
                      <span>{new Date(message.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      {message.lowConfidence && <span className="text-amber-400/80">Needs verification</span>}
                    </div>
                  </div>
                </div>
              ))}
              {typing && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.035] px-4 py-2"><TypingDots /></div>
                </div>
              )}
              {activeForm && current && (
                <div id="concierge-action-form" className="scroll-mt-4">
                  <ConciergeFormTurn action={activeForm} conversation={current} onDone={finishForm} onCancel={() => setActiveForm(null)} />
                </div>
              )}
              {showFeedback && current && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                  <span className="text-[9px] text-mist-500">Was this conversation useful?</span>
                  <div className="flex gap-1">
                    <button type="button" aria-label="This was helpful" onClick={() => setConciergeFeedback(current.id, "helpful")} className="grid h-7 w-7 place-items-center rounded-full border border-white/10 text-mist-500 hover:border-mint-400/30 hover:text-mint-400"><ThumbsUp size={12} /></button>
                    <button type="button" aria-label="This was not helpful" onClick={() => setConciergeFeedback(current.id, "not-helpful")} className="grid h-7 w-7 place-items-center rounded-full border border-white/10 text-mist-500 hover:border-rose-400/30 hover:text-rose-400"><ThumbsDown size={12} /></button>
                  </div>
                </div>
              )}
              {current?.feedback && (
                <div className="flex items-center gap-1.5 text-[8.5px] text-mist-600"><CheckCircle size={11} className="text-mint-400" /> Thank you. Your feedback was recorded for quality review.</div>
              )}
              {lastAssistant?.suggestions && !typing && !activeForm && (
                <div className="flex flex-wrap gap-1.5">
                  {lastAssistant.suggestions.filter(Boolean).slice(0, 4).map((suggestion) => (
                    <button key={suggestion} type="button" onClick={() => send(suggestion)} className="rounded-full border border-white/[0.09] bg-white/[0.025] px-2.5 py-1.5 text-[8.5px] text-mist-400 transition hover:border-electric-400/25 hover:text-mist-100">{suggestion}</button>
                  ))}
                </div>
              )}
              <div ref={messagesEnd} />
            </div>
          </div>

          <div className="shrink-0 border-t border-white/[0.08] bg-[#080726]/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {sendError && <div className="mb-2 text-[9px] text-rose-400">{sendError}</div>}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void send(input);
              }}
              className="flex items-end gap-2 rounded-xl border border-white/[0.1] bg-white/[0.03] p-1.5 focus-within:border-electric-400/40"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(input);
                  }
                }}
                rows={1}
                maxLength={1200}
                placeholder="Ask about a service, price or business challenge..."
                aria-label="Message TK AI Concierge"
                className="max-h-24 min-h-[34px] flex-1 resize-none bg-transparent px-2 py-2 text-[10.5px] leading-4 text-mist-100 placeholder:text-mist-600 focus:outline-none"
              />
              <button type="submit" disabled={!input.trim() || typing} aria-label="Send message" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-electric-500 to-royal-600 text-white transition disabled:opacity-35">
                <PaperPlaneTilt size={14} />
              </button>
            </form>
            <div className="mt-2 flex items-center justify-between gap-2 px-0.5 text-[7.5px] text-mist-600">
              <span className="flex items-center gap-1"><Sparkle size={9} /> AI assistant · may make mistakes</span>
              <a href="/privacy" target="_blank" rel="noreferrer" className="hover:text-mist-400">Privacy</a>
            </div>
            {!availability.online && (
              <p className="mt-1.5 text-[8px] leading-4 text-mist-600">The team is outside configured business hours. The AI can still answer and record a request for follow-up.</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
