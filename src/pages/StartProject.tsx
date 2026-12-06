import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  Check,
  CheckCircle,
  Clock,
  CloudArrowUp,
  Code,
  Compass,
  DeviceMobile,
  EnvelopeSimple,
  GraduationCap,
  Info,
  LockKey,
  Robot,
  SquaresFour,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { PageHero } from "../components/ui/PageHero";
import { BUDGET_RANGES } from "../lib/scoring";
import { emptyAssessment, SERVICE_OPTIONS, STEPS, validateAssessment, validateAssessmentStep, type AssessmentErrors } from "../lib/validation";
import { submitAssessment } from "../lib/store";
import { trackAssessmentStart, trackAssessmentComplete } from "../lib/analytics";
import { usePageMeta } from "../lib/seo";
import type { AssessmentInput, Currency } from "../lib/types";
import { cn } from "../lib/utils";
import { COUNTRIES, INDUSTRY_OPTIONS, BUSINESS_SIZES, BUSINESS_STAGES, SYSTEM_OPTIONS, START_OPTIONS, DELIVERY_OPTIONS, MEETING_OPTIONS } from "../lib/validation";
import { tierPrice } from "../data/pricing";

const DRAFT_KEY = "tk.assessment.draft.v1";

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  website: <Code size={20} weight="duotone" />,
  mobile: <DeviceMobile size={20} weight="duotone" />,
  custom: <SquaresFour size={20} weight="duotone" />,
  ai: <Robot size={20} weight="duotone" />,
  cloud: <CloudArrowUp size={20} weight="duotone" />,
  consultancy: <Compass size={20} weight="duotone" />,
  training: <GraduationCap size={20} weight="duotone" />,
  "not-sure": <Sparkle size={20} weight="duotone" />,
};

function loadDraft(): AssessmentInput {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return emptyAssessment;
    const parsed = JSON.parse(raw) as { input: AssessmentInput; at: number };
    if (parsed.input && Date.now() - parsed.at < 7 * 86_400_000) return { ...emptyAssessment, ...parsed.input };
  } catch {
    // ignore malformed drafts
  }
  return emptyAssessment;
}

function StepDots({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-1.5 lg:hidden">
      {STEPS.map((item) => (
        <div key={item.id} className={cn("h-1 flex-1 rounded-full", item.id < step ? "bg-electric-400" : item.id === step ? "bg-electric-300" : "bg-white/10")} />
      ))}
    </div>
  );
}

export function StartProjectPage() {
  usePageMeta("Start a Project", "Tell TK Software Solutions about your business challenge. A structured assessment without technical jargon.");
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(1);
  const [input, setInput] = useState<AssessmentInput>(loadDraft);
  const [errors, setErrors] = useState<AssessmentErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const startedAt = useRef(Date.now());
  const formTop = useRef<HTMLDivElement>(null);
  const startedTracked = useRef(false);

  useEffect(() => {
    if (startedTracked.current) return;
    startedTracked.current = true;
    trackAssessmentStart();
    const params = new URLSearchParams(location.search);
    const email = params.get("email");
    if (email && !input.contact.email) {
      setInput((prev) => ({ ...prev, contact: { ...prev.contact, email } }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ input, at: Date.now() }));
      setSavedAt(Date.now());
    }, 500);
    return () => window.clearTimeout(timer);
  }, [input]);

  const update = (updater: (prev: AssessmentInput) => AssessmentInput) => {
    setInput((prev) => updater(prev));
    setServerError("");
  };

  const set = (path: string, value: unknown) => {
    update((prev) => {
      const clone = structuredClone(prev);
      const parts = path.split(".");
      let cursor = clone as unknown as Record<string, unknown>;
      for (let i = 0; i < parts.length - 1; i++) cursor = cursor[parts[i]] as Record<string, unknown>;
      cursor[parts[parts.length - 1]] = value;
      return clone;
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[path];
      return next;
    });
  };

  const toggleService = (value: string) => {
    update((prev) => {
      if (value === "not-sure") return { ...prev, services: prev.services.includes("not-sure") ? [] : ["not-sure"] };
      const withoutNotSure = prev.services.filter((service) => service !== "not-sure");
      const exists = withoutNotSure.includes(value);
      return { ...prev, services: exists ? withoutNotSure.filter((service) => service !== value) : [...withoutNotSure, value] };
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next.services;
      return next;
    });
  };

  const goNext = () => {
    const stepErrors = validateAssessmentStep(step, input);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      formTop.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      const first = Object.keys(stepErrors)[0];
      const el = document.getElementById(`field-${first}`) ?? document.querySelector(`[data-field="${first}"]`);
      if (el instanceof HTMLElement) el.focus({ preventScroll: true });
      return;
    }
    setErrors({});
    setStep((current) => Math.min(6, current + 1));
    formTop.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const goBack = () => {
    setErrors({});
    setStep((current) => Math.max(1, current - 1));
    formTop.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const allErrors = validateAssessment(input);
    if (Object.keys(allErrors).length > 0) {
      const stepFor = (key: string) => {
        if (key.startsWith("contact")) return 1;
        if (key.startsWith("business")) return 2;
        if (key.startsWith("services")) return 3;
        if (key.startsWith("challenge")) return 4;
        if (key.startsWith("budget")) return 5;
        return 6;
      };
      const earliest = Math.min(...Object.keys(allErrors).map(stepFor));
      setErrors(allErrors);
      setStep(earliest);
      formTop.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      return;
    }
    setSubmitting(true);
    setServerError("");
    await new Promise((resolve) => setTimeout(resolve, 650));
    const result = submitAssessment(input, { honeypot, startedAt: startedAt.current });
    if (!result.ok || !result.reference) {
      setSubmitting(false);
      setServerError(result.error ?? "Your assessment could not be submitted. Please try again or email us.");
      return;
    }
    sessionStorage.removeItem(DRAFT_KEY);
    trackAssessmentComplete(result.reference);
    navigate(`/start-project/thank-you?ref=${encodeURIComponent(result.reference)}`);
  };

  const progress = Math.round((step / 6) * 100);
  const serviceLabels = useMemo(
    () => input.services.map((value) => SERVICE_OPTIONS.find((option) => option.value === value)?.label ?? value),
    [input.services],
  );
  const budgetLabel = BUDGET_RANGES[input.budget.currency].find((range) => range.value === input.budget.range)?.label;

  return (
    <>
      <PageHero
        eyebrow="Start a Project"
        title={<>Tell us what is <span className="gradient-text">slowing the business down</span>.</>}
        description="You do not need to know which technology you need. Answer six short sections about the business, the friction and the outcome you want. We will do the technical translation."
        meta={[
          { label: "Time required", value: "About 8 minutes" },
          { label: "No obligation", value: "Assessment does not commit you to a project" },
          { label: "Privacy", value: "Your details are not sold or published" },
        ]}
      />

      <section className="border-t border-white/[0.06] pb-20 pt-10 md:pb-28">
        <div className="shell grid gap-8 lg:grid-cols-[300px_1fr]" ref={formTop}>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[22px] border border-white/[0.08] bg-ink-880 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mist-500">Your assessment</span>
                <span className="font-mono text-[11px] text-electric-300">{progress}%</span>
              </div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-electric-500 to-royal-400 transition-all duration-500" style={{ width: `${progress}%` }} /></div>
              <div className="mt-5 hidden space-y-1 lg:block">
                {STEPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id < step) setStep(item.id);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition",
                      item.id === step ? "bg-white/[0.05]" : item.id < step ? "hover:bg-white/[0.03]" : "cursor-default",
                    )}
                  >
                    <span className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[9px]",
                      item.id < step ? "border-mint-400/30 bg-mint-400/10 text-mint-400" : item.id === step ? "border-electric-400/40 bg-electric-500/15 text-electric-300" : "border-white/10 text-mist-600",
                    )}>
                      {item.id < step ? <Check size={11} weight="bold" /> : item.id}
                    </span>
                    <span>
                      <span className={cn("block text-[11.5px]", item.id === step ? "text-white" : "text-mist-300")}>{item.name}</span>
                      <span className="mt-0.5 block text-[9.5px] leading-4 text-mist-600">{item.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-5 border-t border-white/[0.07] pt-4 lg:mt-4">
                <div className="flex items-center gap-1.5 text-[10px] text-mist-500"><LockKey size={11} /> Draft saved in this tab{savedAt ? ` · ${new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</div>
                <p className="mt-2 text-[10px] leading-5 text-mist-600">We only ask for what is needed to review your enquiry.</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
              <p className="text-[10.5px] leading-5 text-mist-500">Stuck on a question? Email <a href="mailto:hello@tksoftwaresolutions.com" className="text-electric-300">hello@tksoftwaresolutions.com</a> and we will help.</p>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 lg:hidden"><StepDots step={step} /></div>
            <div className="overflow-hidden rounded-[26px] border border-white/[0.09] bg-ink-880">
              <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-electric-300">Step {step} of 6</div>
                  <h2 className="mt-1 text-base font-medium text-white">{STEPS[step - 1].name}</h2>
                </div>
                <div className="hidden items-center gap-1.5 text-[10px] text-mist-500 sm:flex"><Clock size={12} /> ~8 minutes</div>
              </div>

              <form onSubmit={onSubmit} noValidate>
                <div className="p-6 md:p-8">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={step}
                      initial={reduce ? false : { opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={reduce ? undefined : { opacity: 0, x: -12 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {step === 1 && (
                        <div>
                          <h3 className="text-xl font-medium text-white">Who should we speak with?</h3>
                          <p className="mt-1.5 text-[12px] leading-6 text-mist-500">We use these details to respond to this enquiry. We do not add you to a marketing list.</p>
                          <div className="mt-6 grid gap-5 sm:grid-cols-2">
                            <div>
                              <label htmlFor="field-contact.name" className="field-label">Full name *</label>
                              <input id="field-contact.name" className="input" autoComplete="name" value={input.contact.name} onChange={(e) => set("contact.name", e.target.value)} aria-invalid={Boolean(errors["contact.name"])} placeholder="Your full name" />
                              {errors["contact.name"] && <p className="field-error">{errors["contact.name"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-contact.email" className="field-label">Work email *</label>
                              <input id="field-contact.email" type="email" className="input" autoComplete="email" value={input.contact.email} onChange={(e) => set("contact.email", e.target.value)} aria-invalid={Boolean(errors["contact.email"])} placeholder="you@company.com" />
                              {errors["contact.email"] && <p className="field-error">{errors["contact.email"]}</p>}
                              <p className="field-hint">A company address helps us verify the organisation.</p>
                            </div>
                            <div>
                              <label htmlFor="field-contact.phone" className="field-label">Phone *</label>
                              <input id="field-contact.phone" type="tel" className="input" autoComplete="tel" value={input.contact.phone} onChange={(e) => set("contact.phone", e.target.value)} aria-invalid={Boolean(errors["contact.phone"])} placeholder="+234 ..." />
                              {errors["contact.phone"] && <p className="field-error">{errors["contact.phone"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-contact.company" className="field-label">Company / organisation *</label>
                              <input id="field-contact.company" className="input" autoComplete="organization" value={input.contact.company} onChange={(e) => set("contact.company", e.target.value)} aria-invalid={Boolean(errors["contact.company"])} placeholder="Organisation name" />
                              {errors["contact.company"] && <p className="field-error">{errors["contact.company"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-contact.country" className="field-label">Country *</label>
                              <select id="field-contact.country" className="select" value={input.contact.country} onChange={(e) => set("contact.country", e.target.value)} aria-invalid={Boolean(errors["contact.country"])}>
                                {COUNTRIES.map((country) => <option key={country}>{country}</option>)}
                              </select>
                              {errors["contact.country"] && <p className="field-error">{errors["contact.country"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-contact.website" className="field-label">Website <span className="font-normal text-mist-600">(optional)</span></label>
                              <input id="field-contact.website" className="input" autoComplete="url" value={input.contact.website} onChange={(e) => set("contact.website", e.target.value)} aria-invalid={Boolean(errors["contact.website"])} placeholder="company.com" />
                              {errors["contact.website"] && <p className="field-error">{errors["contact.website"]}</p>}
                            </div>
                          </div>
                        </div>
                      )}

                      {step === 2 && (
                        <div>
                          <h3 className="text-xl font-medium text-white">A little context about the organisation.</h3>
                          <p className="mt-1.5 text-[12px] leading-6 text-mist-500">This helps us judge technical complexity, readiness and the likely shape of a sensible first phase.</p>
                          <div className="mt-6 grid gap-5 sm:grid-cols-2">
                            <div>
                              <label htmlFor="field-business.industry" className="field-label">Industry *</label>
                              <select id="field-business.industry" className="select" value={input.business.industry} onChange={(e) => set("business.industry", e.target.value)} aria-invalid={Boolean(errors["business.industry"])}>
                                <option value="">Select industry</option>
                                {INDUSTRY_OPTIONS.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              {errors["business.industry"] && <p className="field-error">{errors["business.industry"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-business.size" className="field-label">Business size *</label>
                              <select id="field-business.size" className="select" value={input.business.size} onChange={(e) => set("business.size", e.target.value)} aria-invalid={Boolean(errors["business.size"])}>
                                <option value="">Select team size</option>
                                {BUSINESS_SIZES.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              {errors["business.size"] && <p className="field-error">{errors["business.size"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-business.stage" className="field-label">Business stage *</label>
                              <select id="field-business.stage" className="select" value={input.business.stage} onChange={(e) => set("business.stage", e.target.value)} aria-invalid={Boolean(errors["business.stage"])}>
                                <option value="">Select stage</option>
                                {BUSINESS_STAGES.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              {errors["business.stage"] && <p className="field-error">{errors["business.stage"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-business.systems" className="field-label">Current systems *</label>
                              <select id="field-business.systems" className="select" value={input.business.systems} onChange={(e) => set("business.systems", e.target.value)} aria-invalid={Boolean(errors["business.systems"])}>
                                <option value="">Select the closest match</option>
                                {SYSTEM_OPTIONS.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              {errors["business.systems"] && <p className="field-error">{errors["business.systems"]}</p>}
                            </div>
                          </div>
                          <div className="mt-6 flex gap-3 rounded-xl border border-electric-400/15 bg-electric-600/[0.05] p-4">
                            <Info size={16} className="mt-0.5 shrink-0 text-electric-300" />
                            <p className="text-[11px] leading-5 text-mist-400">Nothing here is used to make an automatic rejection. It helps the team prepare a relevant first conversation.</p>
                          </div>
                        </div>
                      )}

                      {step === 3 && (
                        <div>
                          <h3 className="text-xl font-medium text-white">Where do you need support?</h3>
                          <p className="mt-1.5 text-[12px] leading-6 text-mist-500">Select everything that sounds relevant. If you are not sure, choose “Not sure yet”. That is a valid answer.</p>
                          <div className="mt-6 grid gap-2 sm:grid-cols-2" role="group" aria-label="Services">
                            {SERVICE_OPTIONS.map((service) => {
                              const selected = input.services.includes(service.value);
                              return (
                                <button
                                  key={service.value}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() => toggleService(service.value)}
                                  className={cn(
                                    "flex items-center gap-3 rounded-xl border p-4 text-left transition",
                                    selected ? "border-electric-400/40 bg-electric-500/[0.09]" : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]",
                                  )}
                                >
                                  <span className={cn("grid h-9 w-9 place-items-center rounded-lg border", selected ? "border-electric-400/30 bg-electric-500/15 text-electric-300" : "border-white/10 bg-white/[0.03] text-mist-400")}>{SERVICE_ICONS[service.value]}</span>
                                  <span className={cn("flex-1 text-[12.5px]", selected ? "text-white" : "text-mist-300")}>{service.label}</span>
                                  <span className={cn("grid h-4 w-4 place-items-center rounded-full border", selected ? "border-electric-400 bg-electric-500 text-white" : "border-white/20")}>{selected && <Check size={9} weight="bold" />}</span>
                                </button>
                              );
                            })}
                          </div>
                          {errors.services && <p className="field-error mt-3">{errors.services}</p>}
                        </div>
                      )}

                      {step === 4 && (
                        <div>
                          <h3 className="text-xl font-medium text-white">The challenge, in your words.</h3>
                          <p className="mt-1.5 text-[12px] leading-6 text-mist-500">Technical language is not required. Describe the work as you would to a new colleague.</p>
                          <div className="mt-6 space-y-5">
                            {[
                              { key: "challenge.problem", label: "What problem are you trying to solve? *", hint: "What is happening now, who is affected and how often?", placeholder: "For example: our operations team reconciles stock across three channels by hand every morning..." },
                              { key: "challenge.currentProcess", label: "How do you currently manage this process? *", hint: "Tools, people, handoffs and workarounds are all useful.", placeholder: "Spreadsheets, WhatsApp, a particular tool, manual checks..." },
                              { key: "challenge.notWorking", label: "What is not working? *", hint: "Where does it break, slow down or create risk?", placeholder: "Delays, errors, duplicated work, missing visibility, unhappy customers..." },
                              { key: "challenge.success", label: "What would success look like? *", hint: "Describe the outcome, not a feature list if possible.", placeholder: "Reconciliation under 30 minutes, fewer refunds, clear ownership..." },
                            ].map((field) => {
                              const value = field.key.split(".").reduce<unknown>((obj, key) => (obj as Record<string, unknown>)[key], input) as string;
                              return (
                                <div key={field.key}>
                                  <label htmlFor={`field-${field.key}`} className="field-label">{field.label}</label>
                                  <textarea
                                    id={`field-${field.key}`}
                                    className="textarea min-h-[110px] resize-y"
                                    value={value}
                                    onChange={(e) => set(field.key, e.target.value)}
                                    aria-invalid={Boolean(errors[field.key])}
                                    placeholder={field.placeholder}
                                    maxLength={1200}
                                  />
                                  <div className="mt-1.5 flex justify-between gap-3">
                                    {errors[field.key] ? <p className="field-error">{errors[field.key]}</p> : <p className="field-hint">{field.hint}</p>}
                                    <span className="shrink-0 font-mono text-[9px] text-mist-600">{value.length}/1200</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {step === 5 && (
                        <div>
                          <h3 className="text-xl font-medium text-white">Budget and timing.</h3>
                          <p className="mt-1.5 text-[12px] leading-6 text-mist-500">Ranges help us shape a responsible first phase. “Not sure yet” is acceptable and will not disqualify your enquiry.</p>
                          <div className="mt-6">
                            <div className="field-label">Currency</div>
                            <div className="inline-flex rounded-full border border-white/10 bg-ink-950/60 p-1">
                              {(["NGN", "USD", "GBP"] as Currency[]).map((currency) => (
                                <button
                                  key={currency}
                                  type="button"
                                  onClick={() => {
                                    setInput((prev) => ({ ...prev, budget: { ...prev.budget, currency, range: "" } }));
                                  }}
                                  className={cn("rounded-full px-3.5 py-1.5 text-[11px] transition", input.budget.currency === currency ? "bg-white/10 text-white" : "text-mist-500 hover:text-mist-200")}
                                >
                                  {currency}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="mt-5" id="field-budget.range" tabIndex={-1}>
                            <div className="field-label">Indicative budget range *</div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {BUDGET_RANGES[input.budget.currency].map((range) => (
                                <button
                                  key={range.value}
                                  type="button"
                                  aria-pressed={input.budget.range === range.value}
                                  onClick={() => set("budget.range", range.value)}
                                  className={cn(
                                    "flex items-center justify-between rounded-xl border px-4 py-3 text-left text-[12px] transition",
                                    input.budget.range === range.value ? "border-electric-400/40 bg-electric-500/[0.09] text-white" : "border-white/[0.08] bg-white/[0.02] text-mist-400 hover:border-white/20",
                                  )}
                                >
                                  {range.label}
                                  <span className={cn("grid h-4 w-4 place-items-center rounded-full border", input.budget.range === range.value ? "border-electric-400 bg-electric-500" : "border-white/20")}>{input.budget.range === range.value && <Check size={9} weight="bold" />}</span>
                                </button>
                              ))}
                            </div>
                            {errors["budget.range"] && <p className="field-error">{errors["budget.range"]}</p>}
                          </div>
                          <div className="mt-5 grid gap-5 sm:grid-cols-2">
                            <div>
                              <label htmlFor="field-budget.start" className="field-label">Expected start *</label>
                              <select id="field-budget.start" className="select" value={input.budget.start} onChange={(e) => set("budget.start", e.target.value)} aria-invalid={Boolean(errors["budget.start"])}>
                                <option value="">Select timing</option>
                                {START_OPTIONS.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              {errors["budget.start"] && <p className="field-error">{errors["budget.start"]}</p>}
                            </div>
                            <div>
                              <label htmlFor="field-budget.delivery" className="field-label">Delivery expectation *</label>
                              <select id="field-budget.delivery" className="select" value={input.budget.delivery} onChange={(e) => set("budget.delivery", e.target.value)} aria-invalid={Boolean(errors["budget.delivery"])}>
                                <option value="">Select expectation</option>
                                {DELIVERY_OPTIONS.map((item) => <option key={item}>{item}</option>)}
                              </select>
                              {errors["budget.delivery"] && <p className="field-error">{errors["budget.delivery"]}</p>}
                            </div>
                          </div>
                          <div className="mt-6 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                            <div className="flex items-center justify-between text-[11px] text-mist-400"><span>Published reference starting points</span><Link to="/pricing" className="text-electric-300">View pricing</Link></div>
                            <div className="mt-3 grid grid-cols-3 gap-3">
                              {[
                                { label: "Website", value: tierPrice({ name: "", blurb: "", ngn: 250000, usd: 750, gbp: 550, features: [] }, input.budget.currency) },
                                { label: "AI automation", value: tierPrice({ name: "", blurb: "", ngn: 500000, usd: 1000, gbp: 800, features: [] }, input.budget.currency) },
                                { label: "Managed care", value: tierPrice({ name: "", blurb: "", ngn: 50000, usd: 150, gbp: 120, suffix: "/mo", features: [] }, input.budget.currency) },
                              ].map((item) => (
                                <div key={item.label}><div className="font-mono text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div><div className="mt-1 text-[11px] text-mist-300">{item.value}</div></div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}

                      {step === 6 && (
                        <div>
                          <h3 className="text-xl font-medium text-white">How should we continue?</h3>
                          <p className="mt-1.5 text-[12px] leading-6 text-mist-500">Choose the most convenient way to have a first conversation. We will confirm a time that works.</p>

                          <div className="mt-6">
                            <div className="field-label">Preferred meeting method *</div>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {MEETING_OPTIONS.map((option) => {
                                const selected = input.meeting.preference === option;
                                const icon = option === "WhatsApp" ? <DeviceMobile size={16} /> : option === "Phone call" ? <Clock size={16} /> : option === "Video meeting" ? <Buildings size={16} /> : <EnvelopeSimple size={16} />;
                                return (
                                  <button
                                    key={option}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => set("meeting.preference", option)}
                                    className={cn("flex items-center gap-3 rounded-xl border p-4 text-left text-[12.5px] transition", selected ? "border-electric-400/40 bg-electric-500/[0.09] text-white" : "border-white/[0.08] bg-white/[0.02] text-mist-400 hover:border-white/20")}
                                  >
                                    <span className={selected ? "text-electric-300" : "text-mist-500"}>{icon}</span>
                                    {option}
                                    <span className={cn("ml-auto grid h-4 w-4 place-items-center rounded-full border", selected ? "border-electric-400 bg-electric-500" : "border-white/20")}>{selected && <Check size={9} weight="bold" />}</span>
                                  </button>
                                );
                              })}
                            </div>
                            {errors["meeting.preference"] && <p className="field-error">{errors["meeting.preference"]}</p>}
                          </div>

                          <div className="mt-5">
                            <label htmlFor="field-meeting.notes" className="field-label">Anything else we should know? <span className="font-normal text-mist-600">(optional)</span></label>
                            <textarea id="field-meeting.notes" className="textarea min-h-[90px] resize-y" value={input.meeting.notes} onChange={(e) => set("meeting.notes", e.target.value)} placeholder="Availability, constraints, procurement requirements or a preferred time." />
                          </div>

                          <div className="mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
                            <div className="flex items-center justify-between"><h4 className="text-[12px] font-medium text-mist-200">Review your assessment</h4><button type="button" onClick={() => setStep(1)} className="text-[10px] text-electric-300">Edit</button></div>
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              {[
                                { label: "Contact", value: `${input.contact.name} · ${input.contact.email}` },
                                { label: "Organisation", value: `${input.contact.company} · ${input.contact.country}` },
                                { label: "Industry", value: input.business.industry || "—" },
                                { label: "Services", value: serviceLabels.join(", ") || "—" },
                                { label: "Budget", value: budgetLabel || "—" },
                                { label: "Start", value: input.budget.start || "—" },
                                { label: "Preferred meeting", value: input.meeting.preference },
                                { label: "Reference", value: "Created after submission" },
                              ].map((row) => (
                                <div key={row.label}><div className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-mist-600">{row.label}</div><div className="mt-1 break-words text-[11px] leading-5 text-mist-300">{row.value}</div></div>
                              ))}
                            </div>
                          </div>

                          <div className="mt-6">
                            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                              <input type="checkbox" checked={input.consent} onChange={(e) => set("consent", e.target.checked)} aria-invalid={Boolean(errors.consent)} className="mt-0.5 h-4 w-4 rounded border-white/20 bg-ink-950 accent-electric-500" />
                              <span className="text-[11.5px] leading-5 text-mist-400">I agree that TK Software Solutions may contact me about this enquiry and store the information provided for assessment and follow-up. See the <Link to="/privacy" className="text-electric-300 underline decoration-white/20 underline-offset-4">privacy policy</Link>.</span>
                            </label>
                            {errors.consent && <p className="field-error">{errors.consent}</p>}
                          </div>

                          <div className="sr-only" aria-hidden="true">
                            <label htmlFor="assessment-website">Leave this field empty</label>
                            <input id="assessment-website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                          </div>

                          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/[0.07] p-4">
                            <Sparkle size={15} className="mt-0.5 shrink-0 text-royal-400" />
                            <p className="text-[10.5px] leading-5 text-mist-500">Your assessment is reviewed by our team. A transparent scoring model assists triage; it does not reject enquiries automatically and does not replace a human decision.</p>
                          </div>
                        </div>
                      )}

                      {Object.keys(errors).length > 0 && (
                        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] p-4">
                          <WarningCircle size={16} className="mt-0.5 shrink-0 text-rose-400" />
                          <p className="text-[11.5px] leading-5 text-rose-100/90">Please check the highlighted fields before continuing. Nothing you have entered has been lost.</p>
                        </div>
                      )}
                      {serverError && (
                        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/[0.07] p-4">
                          <WarningCircle size={16} className="mt-0.5 shrink-0 text-rose-400" />
                          <p className="text-[11.5px] leading-5 text-rose-100/90">{serverError}</p>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] bg-white/[0.015] px-6 py-4 md:px-8">
                  <button type="button" onClick={goBack} disabled={step === 1} className="btn btn-ghost btn-sm disabled:opacity-30">
                    <ArrowLeft size={14} /> Back
                  </button>
                  <div className="flex items-center gap-3">
                    <span className="hidden text-[10px] text-mist-600 sm:block">Step {step} of 6</span>
                    {step < 6 ? (
                      <button type="button" onClick={goNext} className="btn btn-primary btn-sm">Continue <ArrowRight size={14} /></button>
                    ) : (
                      <button type="submit" disabled={submitting} className="btn btn-primary btn-sm">
                        {submitting ? "Submitting..." : "Submit assessment"} {!submitting && <CheckCircle size={14} />}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
            <p className="mt-4 px-1 text-[10px] leading-5 text-mist-600">By submitting, you confirm the information is accurate to the best of your knowledge. We do not sell enquiry data. Internal AI analysis is conducted on our systems and access is role-controlled.</p>
          </div>
        </div>
      </section>
    </>
  );
}
