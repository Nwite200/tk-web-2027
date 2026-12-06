import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle, Clock, EnvelopeSimple, FileText, Sparkle, VideoCamera } from "@phosphor-icons/react";
import { PageHero } from "../components/ui/PageHero";
import { CopyButton } from "../components/ui/Bits";
import { findLeadByRef } from "../lib/store";
import { usePageMeta } from "../lib/seo";
import { useDb } from "../lib/store";
import { formatDate } from "../lib/utils";

export function AssessmentThankYouPage() {
  usePageMeta("Assessment received", "Your project assessment has been received by TK Software Solutions.");
  useDb();
  const [params] = useSearchParams();
  const ref = params.get("ref") ?? "";
  const lead = ref ? findLeadByRef(ref) : undefined;

  return (
    <>
      <PageHero
        eyebrow="Assessment received"
        title={<>Thank you. We have the <span className="gradient-text">context</span>.</>}
        description="Your assessment has been recorded. Our team will review it, prepare for a useful first conversation and respond within one business day."
      >
        <div className="mt-10 max-w-2xl rounded-2xl border border-mint-400/20 bg-mint-400/[0.05] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full border border-mint-400/30 bg-mint-400/10 text-mint-400"><CheckCircle size={20} weight="duotone" /></span>
              <div>
                <div className="text-[11px] uppercase tracking-[0.13em] text-mist-500">Your reference</div>
                <div className="mt-0.5 font-mono text-sm text-white">{ref || "Not available"}</div>
              </div>
            </div>
            {ref && <CopyButton value={ref} label="Copy reference" />}
          </div>
        </div>
      </PageHero>

      <section className="border-t border-white/[0.06] py-14 md:py-20">
        <div className="shell grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="text-xl font-semibold text-white">What happens next</h2>
            <div className="mt-6 space-y-2.5">
              {[
                { n: "01", title: "Review", body: "A member of the team reviews your context, identifies missing information and routes it to the right practice lead." },
                { n: "02", title: "A useful first conversation", body: "We confirm the problem, constraints and commercial decision-maker. No generic slide deck." },
                { n: "03", title: "Recommended next step", body: "You receive a clear view of whether we can help, what the first phase could include and an indicative price." },
                { n: "04", title: "Your decision", body: "If the fit is right, we prepare a proposal. If not, we will say so and point you in a sensible direction." },
              ].map((step, index) => (
                <div key={step.n} className="flex gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <span className="font-mono text-[10px] text-electric-400/70">{step.n}</span>
                  <div>
                    <h3 className="text-[13px] font-medium text-mist-100">{step.title}</h3>
                    <p className="mt-1 text-[11.5px] leading-5 text-mist-500">{step.body}</p>
                  </div>
                  {index === 0 && <Clock size={15} className="ml-auto shrink-0 text-mist-600" />}
                </div>
              ))}
            </div>

            {lead && (
              <div className="mt-8 rounded-2xl border border-white/[0.08] bg-ink-880 p-5">
                <div className="flex items-center gap-2 text-[11px] font-medium text-mist-200"><FileText size={14} className="text-electric-300" /> Your submitted summary</div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {[
                    { label: "Organisation", value: lead.contact.company },
                    { label: "Contact", value: lead.contact.name },
                    { label: "Country", value: lead.contact.country },
                    { label: "Submitted", value: formatDate(lead.createdAt) },
                    { label: "Service interest", value: lead.services.map((s) => s.replace("-", " ")).join(", ") },
                    { label: "Preferred meeting", value: lead.meeting.preference },
                  ].map((row) => (
                    <div key={row.label}>
                      <div className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-mist-600">{row.label}</div>
                      <div className="mt-1 text-[11.5px] capitalize text-mist-300">{row.value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-start gap-2 border-t border-white/[0.06] pt-4 text-[10px] leading-5 text-mist-500">
                  <Sparkle size={12} className="mt-0.5 shrink-0 text-royal-400" />
                  A transparent internal assessment assists triage. It is reviewed by a person and never used to reject an enquiry automatically.
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <h2 className="text-sm font-medium text-white">Need to add something?</h2>
              <p className="mt-2 text-[11.5px] leading-6 text-mist-500">Reply to the confirmation email or send a note quoting your reference. We will attach it to the enquiry.</p>
              <a href={`mailto:hello@tksoftwaresolutions.com?subject=${encodeURIComponent(`Project assessment ${ref}`)}`} className="btn btn-secondary btn-sm mt-4 w-full">
                <EnvelopeSimple size={14} /> Email the team
              </a>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
              <h2 className="text-sm font-medium text-white">Prefer to talk sooner?</h2>
              <p className="mt-2 text-[11.5px] leading-6 text-mist-500">If the matter is urgent, email us with “Urgent” in the subject and your reference. We will prioritise routing.</p>
              <Link to="/contact" className="btn btn-secondary btn-sm mt-4 w-full">Contact options <ArrowRight size={13} /></Link>
            </div>
            <div className="rounded-2xl border border-electric-400/20 bg-gradient-to-b from-electric-600/[0.10] to-ink-900 p-5">
              <div className="flex items-center gap-2 text-[12px] font-medium text-white"><VideoCamera size={15} className="text-electric-300" /> While you wait</div>
              <p className="mt-2 text-[11px] leading-6 text-mist-400">Read how we think about AI boundaries, automation ROI and custom software decisions.</p>
              <Link to="/insights" className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-electric-300 hover:text-white">Browse insights <ArrowRight size={12} /></Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
