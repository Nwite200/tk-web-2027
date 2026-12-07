import { useMemo, useState } from "react";
import { ArrowRight, CheckCircle, LockKey, WarningCircle, X } from "@phosphor-icons/react";
import type { ConciergeConversation } from "../../lib/types";
import { useDb, captureConciergeLead, captureConciergeHandover, captureConciergeSupport } from "../../lib/store";
import { COUNTRIES } from "../../lib/validation";
import { INDUSTRIES } from "../../data/industries";
import { BUDGET_RANGES } from "../../lib/scoring";
import { START_OPTIONS } from "../../lib/validation";
import { cn } from "../../lib/utils";

const MEETING_OPTIONS = ["Video meeting", "Phone call", "WhatsApp", "Email"];
const TIMELINE_OPTIONS = START_OPTIONS.filter((option) => option !== "Immediately");

function FormShell({ title, description, children, onCancel }: { title: string; description: string; children: React.ReactNode; onCancel: () => void }) {
  return (
    <div className="rounded-xl border border-electric-400/20 bg-ink-950/70 p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-medium text-mist-100">{title}</div>
          <p className="mt-1 text-[9px] leading-4 text-mist-500">{description}</p>
        </div>
        <button type="button" onClick={onCancel} aria-label="Close form" className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-white/10 text-mist-500 hover:text-white">
          <X size={11} />
        </button>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Field({ label, children, required = true }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[9px] font-medium text-mist-400">{label}{required ? " *" : " (optional)"}</span>
      {children}
    </label>
  );
}

function Consent({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-2">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-3.5 w-3.5 rounded border-white/20 bg-ink-950 accent-electric-500" />
      <span className="text-[8.5px] leading-4 text-mist-500">I agree that TK Software Solutions may contact me about this enquiry and store the information I provide for follow-up. See the <a href="/privacy" target="_blank" rel="noreferrer" className="text-electric-300 underline decoration-white/20 underline-offset-2">privacy policy</a>.</span>
    </label>
  );
}

function ErrorLine({ message }: { message: string }) {
  if (!message) return null;
  return <div className="flex items-start gap-1.5 rounded-lg border border-rose-400/25 bg-rose-400/[0.07] p-2 text-[9px] leading-4 text-rose-100/90"><WarningCircle size={11} className="mt-0.5 shrink-0 text-rose-400" />{message}</div>;
}

export function LeadCaptureForm({ conversation, onDone, onCancel }: { conversation: ConciergeConversation; onDone: (message: string) => void; onCancel: () => void }) {
  const db = useDb();
  const config = db.concierge;
  const [form, setForm] = useState({
    name: conversation.facts.name ?? "",
    email: conversation.facts.email ?? "",
    phone: conversation.facts.phone ?? "",
    whatsapp: "",
    company: conversation.facts.company ?? "",
    country: conversation.facts.country ?? "Nigeria",
    industry: conversation.facts.industry ?? "",
    budget: conversation.facts.budget ?? "not-sure",
    currency: "NGN" as "NGN" | "USD" | "GBP",
    timeline: conversation.facts.timeline ?? "Not sure yet",
    meetingPreference: conversation.facts.meetingPreference ?? "Video meeting",
    preferredTime: conversation.facts.preferredTime ?? "",
    notes: conversation.facts.challenge ?? "",
    consent: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const budgets = useMemo(() => BUDGET_RANGES[form.currency], [form.currency]);

  if (!config.leadCaptureEnabled) {
    return <FormShell title="Lead capture is unavailable" description="The team has disabled contact capture in the Concierge. You can still email hello@tksoftwaresolutions.com." onCancel={onCancel}><button type="button" onClick={onCancel} className="btn btn-secondary btn-sm w-full">Continue chatting</button></FormShell>;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.consent) { setError("Please confirm consent before sharing your details."); return; }
    setBusy(true);
    setError("");
    await new Promise((resolve) => setTimeout(resolve, 350));
    const result = captureConciergeLead(conversation.id, { ...form });
    setBusy(false);
    if (!result.ok) { setError(result.error ?? "Your details could not be saved. Please try again."); return; }
    onDone(`Thank you${form.name ? `, ${form.name.split(" ")[0]}` : ""}. Your enquiry is recorded with reference ${result.reference}.${result.duplicate ? " I linked this conversation to the existing record for your organisation." : ""} The team will review the context and follow up within one business day.${config.calendarConfigured ? "" : " Your preferred time is a request, not a confirmed booking."}`);
  };

  return (
    <FormShell title="Connect with the TK team" description="Share only what you are comfortable providing. This creates a lead record for a human to review; it does not commit you to a project." onCancel={onCancel}>
      <form onSubmit={submit} className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Full name"><input autoFocus className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></Field>
          <Field label="Work email"><input type="email" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Company"><input className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} autoComplete="organization" /></Field>
          <Field label="Country"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>{COUNTRIES.map((country) => <option key={country}>{country}</option>)}</select></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Phone" required={false}><input type="tel" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></Field>
          <Field label="WhatsApp" required={false}><input type="tel" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></Field>
        </div>
        <Field label="Industry"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })}><option value="">Select industry</option>{INDUSTRIES.map((industry) => <option key={industry.slug} value={industry.slug}>{industry.name}</option>)}<option value="Other">Other</option></select></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Budget range"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })}>{budgets.map((range) => <option key={range.value} value={range.value}>{range.label}</option>)}</select></Field>
          <Field label="Currency"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as typeof form.currency, budget: "not-sure" })}><option value="NGN">NGN</option><option value="USD">USD</option><option value="GBP">GBP</option></select></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Preferred meeting"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.meetingPreference} onChange={(e) => setForm({ ...form, meetingPreference: e.target.value })}>{MEETING_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></Field>
          <Field label="Start timing"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })}>{TIMELINE_OPTIONS.map((option) => <option key={option}>{option}</option>)}</select></Field>
        </div>
        <Field label="Preferred date and time (request only)" required={false}><input type="datetime-local" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400 [color-scheme:dark]" value={form.preferredTime} onChange={(e) => setForm({ ...form, preferredTime: e.target.value })} /></Field>
        <Field label="Anything important for the team" required={false}><textarea rows={2} className="w-full resize-y rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] leading-4 text-mist-100 outline-none focus:border-electric-400" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Deadline, procurement process, current systems or the outcome you need." /></Field>
        <Consent checked={form.consent} onChange={(value) => setForm({ ...form, consent: value })} />
        <ErrorLine message={error} />
        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy} className="btn btn-primary btn-sm flex-1">{busy ? "Saving..." : "Send to the team"} {!busy && <ArrowRight size={12} />}</button>
          <button type="button" onClick={onCancel} className="text-[9px] text-mist-500 hover:text-mist-300">Continue anonymously</button>
        </div>
        <p className="flex items-center gap-1 text-[8px] text-mist-600"><LockKey size={9} /> Stored in the internal TK workspace. Not published.</p>
      </form>
    </FormShell>
  );
}

export function HandoverForm({ conversation, onDone, onCancel }: { conversation: ConciergeConversation; onDone: (message: string) => void; onCancel: () => void }) {
  const db = useDb();
  const [form, setForm] = useState({
    name: conversation.facts.name ?? "",
    email: conversation.facts.email ?? "",
    phone: conversation.facts.phone ?? "",
    company: conversation.facts.company ?? "",
    reason: "Requested human assistance",
    urgency: "normal" as "low" | "normal" | "urgent",
    department: "general" as "sales" | "support" | "billing" | "partnership" | "general",
    notes: conversation.facts.challenge ?? "",
    consent: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!db.concierge.handoverEnabled) {
    return <FormShell title="Human handover is unavailable" description="The team has disabled handover in this environment. Please email hello@tksoftwaresolutions.com." onCancel={onCancel}><button type="button" onClick={onCancel} className="btn btn-secondary btn-sm w-full">Continue chatting</button></FormShell>;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.consent) { setError("Please confirm consent so the team may contact you."); return; }
    setBusy(true); setError("");
    await new Promise((resolve) => setTimeout(resolve, 350));
    const result = captureConciergeHandover(conversation.id, form);
    setBusy(false);
    if (!result.ok) { setError(result.error ?? "The handover could not be created. Please try again."); return; }
    onDone(`I have recorded a handover for the ${form.department} team with ${form.urgency} urgency. I cannot confirm that someone is available immediately; the team will follow up through the contact details you provided.`);
  };

  return (
    <FormShell title="Request a human follow-up" description="I will pass the context to the TK team. This is a recorded request, not a confirmed live connection." onCancel={onCancel}>
      <form onSubmit={submit} className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Full name"><input autoFocus className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></Field>
          <Field label="Email"><input type="email" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Phone" required={false}><input type="tel" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></Field>
          <Field label="Company" required={false}><input className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} autoComplete="organization" /></Field>
        </div>
        <Field label="Reason"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })}><option>Requested human assistance</option><option>Enterprise procurement</option><option>Complex technical requirement</option><option>Complaint</option><option>Billing or payment</option><option>Partnership enquiry</option><option>Existing client support</option><option>Other</option></select></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Urgency"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value as typeof form.urgency })}><option value="normal">Normal</option><option value="urgent">Urgent</option><option value="low">Low</option></select></Field>
          <Field label="Department"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value as typeof form.department })}><option value="general">General</option><option value="sales">Sales</option><option value="support">Support</option><option value="billing">Billing</option><option value="partnership">Partnerships</option></select></Field>
        </div>
        <Field label="Context for the team" required={false}><textarea rows={2} className="w-full resize-y rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] leading-4 text-mist-100 outline-none focus:border-electric-400" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Anything the team should know before replying." /></Field>
        <Consent checked={form.consent} onChange={(value) => setForm({ ...form, consent: value })} />
        <ErrorLine message={error} />
        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy} className="btn btn-primary btn-sm flex-1">{busy ? "Recording..." : "Request handover"} {!busy && <ArrowRight size={12} />}</button>
          <button type="button" onClick={onCancel} className="text-[9px] text-mist-500 hover:text-mist-300">Not now</button>
        </div>
      </form>
    </FormShell>
  );
}

export function SupportForm({ conversation, onDone, onCancel }: { conversation: ConciergeConversation; onDone: (message: string) => void; onCancel: () => void }) {
  const db = useDb();
  const [form, setForm] = useState({
    name: conversation.facts.name ?? "",
    email: conversation.facts.email ?? "",
    company: conversation.facts.company ?? "",
    ticketRef: "",
    subject: "",
    description: conversation.facts.challenge ?? "",
    priority: "medium" as "low" | "medium" | "high" | "critical",
    consent: false,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!db.concierge.supportEnabled) {
    return <FormShell title="Support capture is unavailable" description="Please email hello@tksoftwaresolutions.com with your project name and issue." onCancel={onCancel}><button type="button" onClick={onCancel} className="btn btn-secondary btn-sm w-full">Continue chatting</button></FormShell>;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.consent) { setError("Please confirm consent so the support team may contact you."); return; }
    setBusy(true); setError("");
    await new Promise((resolve) => setTimeout(resolve, 350));
    const result = captureConciergeSupport(conversation.id, form);
    setBusy(false);
    if (!result.ok) { setError(result.error ?? "The support request could not be created. Please try again."); return; }
    onDone(`Your support request has been recorded and routed to the support team. The team will verify account ownership before discussing any private project records. ${db.concierge.calendarConfigured ? "" : "No live human availability was assumed."}`);
  };

  return (
    <FormShell title="Create a support request" description="For existing clients. Do not share passwords or sensitive records. The team will verify ownership before discussing your account." onCancel={onCancel}>
      <form onSubmit={submit} className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Full name"><input className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></Field>
          <Field label="Email"><input type="email" className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Organisation" required={false}><input className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} autoComplete="organization" /></Field>
          <Field label="Ticket reference" required={false}><input className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.ticketRef} onChange={(e) => setForm({ ...form, ticketRef: e.target.value })} /></Field>
        </div>
        <Field label="Subject"><input className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Short summary of the issue" /></Field>
        <Field label="What is happening?"><textarea rows={3} className="w-full resize-y rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] leading-4 text-mist-100 outline-none focus:border-electric-400" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Field label="Priority"><select className="w-full rounded-lg border border-white/10 bg-ink-950/70 px-2.5 py-2 text-[10px] text-mist-100 outline-none focus:border-electric-400" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as typeof form.priority })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></Field>
        <Consent checked={form.consent} onChange={(value) => setForm({ ...form, consent: value })} />
        <ErrorLine message={error} />
        <div className="flex items-center gap-2">
          <button type="submit" disabled={busy} className="btn btn-primary btn-sm flex-1">{busy ? "Recording..." : "Create support request"} {!busy && <ArrowRight size={12} />}</button>
          <button type="button" onClick={onCancel} className="text-[9px] text-mist-500 hover:text-mist-300">Not now</button>
        </div>
      </form>
    </FormShell>
  );
}

export function ConciergeSuccess({ children }: { children: React.ReactNode }) {
  return <div className="flex items-start gap-2 rounded-lg border border-mint-400/20 bg-mint-400/[0.06] p-2.5 text-[9px] leading-4 text-mist-300"><CheckCircle size={13} className="mt-0.5 shrink-0 text-mint-400" />{children}</div>;
}

export function ConciergeFormTurn({ action, conversation, onDone, onCancel }: { action: NonNullable<ConciergeConversation["messages"][number]["action"]>; conversation: ConciergeConversation; onDone: (message: string) => void; onCancel: () => void }) {
  if (action === "lead-capture" || action === "schedule") return <LeadCaptureForm conversation={conversation} onDone={onDone} onCancel={onCancel} />;
  if (action === "human-handover") return <HandoverForm conversation={conversation} onDone={onDone} onCancel={onCancel} />;
  if (action === "support") return <SupportForm conversation={conversation} onDone={onDone} onCancel={onCancel} />;
  return null;
}

export function cnConcierge(...classes: (string | false | null | undefined)[]) {
  return cn(...classes);
}
