import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle, Clock, EnvelopeSimple, LockKey, MapPin, PaperPlaneTilt, Phone, ShieldCheck } from "@phosphor-icons/react";
import { PageHero } from "../components/ui/PageHero";
import { InlineAlert } from "../components/ui/Bits";
import { submitContactEnquiry } from "../lib/store";
import { trackEvent } from "../lib/analytics";
import { usePageMeta } from "../lib/seo";
import { COUNTRIES, isValidEmail } from "../lib/validation";
import { cn } from "../lib/utils";

const TOPICS = ["Website", "Mobile application", "Custom software", "AI and automation", "Cloud engineering", "Consultancy", "Training", "General enquiry"];

interface FormState {
  name: string;
  email: string;
  company: string;
  country: string;
  topic: string;
  message: string;
  consent: boolean;
}

const initial: FormState = { name: "", email: "", company: "", country: "Nigeria", topic: "General enquiry", message: "", consent: false };

export function ContactPage() {
  usePageMeta("Contact", "Contact TK Software Solutions about software engineering, AI automation or technology consultancy.");
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter your full name.";
    if (!form.email.trim()) next.email = "Enter your work email.";
    else if (!isValidEmail(form.email)) next.email = "Enter a valid email address.";
    if (!form.company.trim()) next.company = "Enter your organisation name.";
    if (!form.message.trim()) next.message = "Tell us how we can help.";
    else if (form.message.trim().length < 20) next.message = "Please add a little more detail (at least 20 characters).";
    if (!form.consent) next.consent = "Please confirm we may respond to your enquiry.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setStatus("submitting");
    setMessage("");
    await new Promise((resolve) => setTimeout(resolve, 450));
    const result = submitContactEnquiry(
      { ...form, country: form.country },
      honeypot,
    );
    if (!result.ok) {
      setStatus("error");
      setMessage(result.error ?? "Your message could not be submitted. Please email us directly.");
      return;
    }
    setStatus("success");
    setReference(result.reference ?? "");
    setForm(initial);
    trackEvent("event", "Contact form submitted", { reference: result.reference ?? "" });
  };

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={<>Start with a <span className="gradient-text">real conversation</span>.</>}
        description="Tell us what you are working on or what is not working. We will route your message to the right person and respond within one business day."
        meta={[
          { label: "Response target", value: "Within one business day" },
          { label: "Based in", value: "Lagos, Nigeria" },
          { label: "Working hours", value: "Mon–Fri, WAT (GMT+1)" },
        ]}
      />

      <section className="border-t border-white/[0.06] py-14 md:py-20">
        <div className="shell grid gap-10 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="rounded-[26px] border border-white/[0.09] bg-ink-880 p-6 md:p-9">
            {status === "success" ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                <div className="grid h-16 w-16 place-items-center rounded-full border border-mint-400/30 bg-mint-400/10 text-mint-400"><CheckCircle size={32} weight="duotone" /></div>
                <h2 className="mt-6 text-2xl font-semibold text-white">Message received.</h2>
                <p className="mt-3 max-w-md text-sm leading-7 text-mist-400">Thank you. Your message has been recorded and routed to the team. We will respond within one business day.</p>
                {reference && (
                  <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-mist-500">Reference</div>
                    <div className="mt-1 font-mono text-sm text-mist-100">{reference}</div>
                  </div>
                )}
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link to="/start-project" className="btn btn-primary btn-sm">Complete a full assessment <ArrowRight size={13} /></Link>
                  <Link to="/insights" className="btn btn-secondary btn-sm">Read our insights</Link>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate>
                <div className="flex items-center gap-2 text-[11px] text-mist-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-mint-400 shadow-[0_0_8px_2px_rgba(72,221,164,0.25)]" />
                  All fields marked * are required
                </div>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="field-label">Full name *</label>
                    <input id="contact-name" className="input" autoComplete="name" value={form.name} onChange={(e) => update("name", e.target.value)} aria-invalid={Boolean(errors.name)} placeholder="Your name" />
                    {errors.name && <p className="field-error">{errors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="field-label">Work email *</label>
                    <input id="contact-email" type="email" className="input" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} aria-invalid={Boolean(errors.email)} placeholder="you@company.com" />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                  </div>
                  <div>
                    <label htmlFor="contact-company" className="field-label">Organisation *</label>
                    <input id="contact-company" className="input" autoComplete="organization" value={form.company} onChange={(e) => update("company", e.target.value)} aria-invalid={Boolean(errors.company)} placeholder="Company or team" />
                    {errors.company && <p className="field-error">{errors.company}</p>}
                  </div>
                  <div>
                    <label htmlFor="contact-country" className="field-label">Country *</label>
                    <select id="contact-country" className="select" value={form.country} onChange={(e) => update("country", e.target.value)}>
                      {COUNTRIES.map((country) => <option key={country}>{country}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="contact-topic" className="field-label">What is this about? *</label>
                    <select id="contact-topic" className="select" value={form.topic} onChange={(e) => update("topic", e.target.value)}>
                      {TOPICS.map((topic) => <option key={topic}>{topic}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="contact-message" className="field-label">How can we help? *</label>
                    <textarea
                      id="contact-message"
                      className="textarea min-h-[150px] resize-y"
                      value={form.message}
                      onChange={(e) => update("message", e.target.value)}
                      aria-invalid={Boolean(errors.message)}
                      placeholder="Share the context, the problem and any deadline. Please avoid sending confidential information in this first message."
                    />
                    <div className="mt-1.5 flex justify-between gap-4">
                      {errors.message ? <p className="field-error">{errors.message}</p> : <p className="field-hint">A paragraph is enough. We will ask focused questions if needed.</p>}
                      <span className="shrink-0 font-mono text-[10px] text-mist-600">{form.message.length}/1200</span>
                    </div>
                  </div>
                </div>

                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact-website">Leave this field empty</label>
                  <input id="contact-website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>

                <div className="mt-6">
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                    <input type="checkbox" checked={form.consent} onChange={(e) => update("consent", e.target.checked)} aria-invalid={Boolean(errors.consent)} className="mt-0.5 h-4 w-4 rounded border-white/20 bg-ink-950 accent-electric-500" />
                    <span className="text-[11.5px] leading-5 text-mist-400">I agree that TK Software Solutions may contact me about this enquiry and store the information I have provided for that purpose. See the <Link to="/privacy" className="text-electric-300 underline decoration-white/20 underline-offset-4">privacy policy</Link>.</span>
                  </label>
                  {errors.consent && <p className="field-error">{errors.consent}</p>}
                </div>

                {status === "error" && <div className="mt-5"><InlineAlert tone="danger" title="Submission failed">{message}</InlineAlert></div>}

                <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <p className="flex items-center gap-1.5 text-[10.5px] text-mist-500"><LockKey size={12} /> Your message is stored securely and not published.</p>
                  <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={status === "submitting"}>
                    {status === "submitting" ? "Sending..." : "Send message"}
                    <PaperPlaneTilt size={15} />
                  </button>
                </div>
              </form>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <h2 className="text-sm font-medium text-white">Direct contact</h2>
              <div className="mt-5 space-y-4">
                <a href="mailto:hello@tksoftwaresolutions.com" className="flex items-start gap-3 text-sm text-mist-300 transition hover:text-white">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-electric-300"><EnvelopeSimple size={16} /></span>
                  <span><span className="block text-[10px] uppercase tracking-[0.12em] text-mist-500">Email</span>hello@tksoftwaresolutions.com</span>
                </a>
                <div className="flex items-start gap-3 text-sm text-mist-300">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-electric-300"><MapPin size={16} /></span>
                  <span><span className="block text-[10px] uppercase tracking-[0.12em] text-mist-500">Location</span>Lagos, Nigeria · remote-first delivery</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-mist-300">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-electric-300"><Clock size={16} /></span>
                  <span><span className="block text-[10px] uppercase tracking-[0.12em] text-mist-500">Response</span>Within one business day</span>
                </div>
                <div className="flex items-start gap-3 text-sm text-mist-300">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-electric-300"><Phone size={16} /></span>
                  <span><span className="block text-[10px] uppercase tracking-[0.12em] text-mist-500">Call or WhatsApp</span>Shared after initial contact to protect the team's focus</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-electric-400/20 bg-gradient-to-b from-electric-600/[0.10] to-ink-900 p-5">
              <h2 className="text-sm font-medium text-white">Planning a project?</h2>
              <p className="mt-2 text-[11.5px] leading-6 text-mist-400">The structured assessment captures the context we need to prepare properly. It takes about eight minutes.</p>
              <Link to="/start-project" className="btn btn-primary btn-sm mt-4 w-full">Start a Project <ArrowRight size={13} /></Link>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <div className="flex items-center gap-2 text-[11px] font-medium text-mist-200"><ShieldCheck size={14} className="text-mint-400" /> Confidentiality</div>
              <p className="mt-2 text-[11px] leading-5 text-mist-500">Please do not send passwords, financial records or sensitive personal data in a first message. We will agree a secure exchange method if the engagement requires it.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
