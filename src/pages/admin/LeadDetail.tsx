import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  EnvelopeSimple,
  FileText,
  Globe,
  Lightning,
  MapPin,
  Phone,
  Robot,
  Sparkle,
  UserSwitch,
  WarningCircle,
  WhatsappLogo,
} from "@phosphor-icons/react";
import {
  AdminPageHeader,
  AdminTabs,
  Avatar,
  Panel,
  ProgressBar,
  ScoreRing,
  Select,
} from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import {
  addLeadNote,
  assignLead,
  can,
  convertLeadToClient,
  createProposalFromLead,
  currentUser,
  generateOutreachDraft,
  rerunLeadAssessment,
  scheduleFollowUp,
  updateLeadStatus,
  useDb,
  useCurrentUser,
} from "../../lib/store";
import { BUDGET_RANGES, SERVICE_REQUIREMENTS } from "../../lib/scoring";
import { leadValue } from "../../lib/metrics";
import { formatDate, formatDateTime, money, relativeTime } from "../../lib/utils";
import { NotFoundPage } from "../NotFound";

const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal", label: "Proposal" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

const CLASS_STYLES: Record<string, string> = {
  "Priority opportunity": "border-mint-400/25 bg-mint-400/10 text-mint-400",
  "Qualified opportunity": "border-electric-400/25 bg-electric-500/10 text-electric-300",
  Nurture: "border-amber-400/25 bg-amber-400/10 text-amber-400",
  "Early-stage enquiry": "border-white/10 bg-white/5 text-mist-400",
};

export function LeadDetailPage() {
  const { id } = useParams();
  const db = useDb();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [tab, setTab] = useState("assessment");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "error" | "info"; text: string } | null>(null);
  const [followUp, setFollowUp] = useState<string>("");
  const lead = db.leads.find((item) => item.id === id);

  if (!lead) return <NotFoundPage />;

  const canWrite = can(user?.role, "leads:write");
  const canPropose = can(user?.role, "proposals:write");
  const canClients = can(user?.role, "clients:write");
  const canAi = can(user?.role, "ai:run");
  const linkedProposals = db.proposals.filter((proposal) => proposal.leadId === lead.id);
  const conciergeConversation = db.conversations.find((conversation) => conversation.leadId === lead.id);
  const budgetLabel = BUDGET_RANGES[lead.budget.currency].find((range) => range.value === lead.budget.range)?.label ?? "Not established";
  const ownerOptions = [{ value: "Unassigned", label: "Unassigned" }, ...db.team.map((member) => ({ value: member.name, label: member.name }))];
  const phoneDigits = lead.contact.phone.replace(/[^\d]/g, "");
  const isOverdue = lead.followUpAt && new Date(lead.followUpAt).getTime() < Date.now() && !["won", "lost"].includes(lead.status);

  const run = (fn: () => void, success: string) => {
    try {
      fn();
      setFeedback({ tone: "success", text: success });
    } catch (error) {
      setFeedback({ tone: "error", text: error instanceof Error ? error.message : "Action could not be completed." });
    }
  };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/leads" className="flex items-center gap-1.5 text-[10px] text-mist-500 transition hover:text-white"><ArrowLeft size={12} /> Back to leads</Link>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] text-mist-600">{lead.ref}</span>
          <StatusBadge status={lead.status} />
        </div>
      </div>

      <AdminPageHeader
        eyebrow={`${lead.source} · ${formatDate(lead.createdAt)}`}
        title={lead.contact.company || lead.contact.name}
        description={`${lead.contact.name} · ${lead.business.industry} · ${lead.business.size} · ${lead.contact.country}`}
        actions={
          <>
            <a href={`mailto:${lead.contact.email}`} className="btn btn-secondary btn-sm"><EnvelopeSimple size={13} /> Email</a>
            <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm"><WhatsappLogo size={13} /> WhatsApp</a>
            {canPropose && <button type="button" className="btn btn-primary btn-sm" onClick={() => { try { const proposal = createProposalFromLead(lead.id); navigate(`/admin/proposals?proposal=${proposal.id}`); } catch (error) { setFeedback({ tone: "error", text: error instanceof Error ? error.message : "Could not create proposal." }); } }}><FileText size={13} /> Create proposal</button>}
          </>
        }
      />

      {feedback && (
        <div className={`mb-4 flex items-start gap-2 rounded-lg border p-3 text-[10.5px] leading-5 ${feedback.tone === "error" ? "border-rose-400/25 bg-rose-400/[0.07] text-rose-100/90" : feedback.tone === "success" ? "border-mint-400/25 bg-mint-400/[0.07] text-mist-300" : "border-electric-400/25 bg-electric-500/[0.07] text-mist-300"}`}>
          {feedback.tone === "error" ? <WarningCircle size={14} className="mt-0.5 shrink-0 text-rose-400" /> : <CheckCircle size={14} className="mt-0.5 shrink-0 text-mint-400" />}
          <span className="flex-1">{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-[9px] uppercase tracking-[0.1em] opacity-60">Dismiss</button>
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-3">
          <Panel noPadding className="overflow-hidden">
            <div className="relative p-5">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-electric-600/10 blur-[60px]" />
              <div className="relative flex flex-wrap items-start gap-5">
                <ScoreRing score={lead.score} size={96} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2.5 py-1 text-[9.5px] font-medium ${CLASS_STYLES[lead.classification]}`}>{lead.classification}</span>
                    {isOverdue && <span className="rounded-full border border-rose-400/25 bg-rose-400/10 px-2 py-1 text-[9px] text-rose-400">Follow-up overdue</span>}
                  </div>
                  <p className="mt-3 text-[11.5px] leading-6 text-mist-300">{lead.assessment.summary}</p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[9.5px] text-mist-500">
                    <span className="flex items-center gap-1"><Lightning size={10} className="text-amber-400" /> {lead.assessment.urgency}</span>
                    <span>{lead.assessment.technicalComplexity} technical complexity</span>
                    <span>{lead.assessment.recurringPotential} recurring potential</span>
                    <span>Assessed {relativeTime(lead.assessment.generatedAt)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-px border-t border-white/[0.06] bg-white/[0.05] sm:grid-cols-4">
              {[
                { label: "Estimated value", value: money(leadValue(lead), "NGN", true) },
                { label: "Budget", value: budgetLabel },
                { label: "Start", value: lead.budget.start },
                { label: "Owner", value: lead.owner },
              ].map((item) => (
                <div key={item.label} className="bg-[#080726] px-4 py-3">
                  <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div>
                  <div className="mt-1 truncate text-[10.5px] text-mist-200">{item.value}</div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel noPadding>
            <div className="px-3 pt-2">
              <AdminTabs
                tabs={[
                  { key: "assessment", label: "AI assessment" },
                  { key: "brief", label: "Enquiry brief" },
                  { key: "activity", label: "Notes & activity", count: lead.notes.length },
                ]}
                active={tab}
                onChange={setTab}
              />
            </div>

            {tab === "assessment" && (
              <div className="p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[12px] font-medium text-mist-100">Transparent scoring breakdown</h3>
                    <p className="mt-0.5 text-[9.5px] text-mist-500">Weighted 0–100 assessment. Each dimension includes its reasoning.</p>
                  </div>
                  <span className="rounded-full border border-royal-400/20 bg-royal-500/[0.07] px-2 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-royal-400">{lead.assessment.generatedBy === "rule-engine" ? "Rule engine" : "AI provider"}</span>
                </div>
                <div className="space-y-3">
                  {lead.assessment.dimensions.map((dimension) => (
                    <div key={dimension.key} className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[10.5px] font-medium text-mist-200">{dimension.label}</span>
                        <div className="flex items-center gap-2 text-[8.5px] text-mist-600"><span>weight {dimension.weight}%</span><span className="font-mono text-[10px] text-mist-300">{dimension.score}</span></div>
                      </div>
                      <ProgressBar value={dimension.score} className="mt-2" tone={dimension.score >= 70 ? "mint" : dimension.score >= 50 ? "electric" : "amber"} />
                      <p className="mt-2 text-[9.5px] leading-4 text-mist-500">{dimension.reason}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3.5">
                    <h4 className="flex items-center gap-1.5 text-[10px] font-medium text-amber-400"><WarningCircle size={12} /> Missing information</h4>
                    <ul className="mt-2.5 space-y-2">
                      {lead.assessment.missing.map((item) => <li key={item} className="flex gap-2 text-[9.5px] leading-4 text-mist-400"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400/70" />{item}</li>)}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-electric-400/15 bg-electric-500/[0.04] p-3.5">
                    <h4 className="flex items-center gap-1.5 text-[10px] font-medium text-electric-300"><Sparkle size={12} /> Recommended discovery questions</h4>
                    <ul className="mt-2.5 space-y-2">
                      {lead.assessment.questions.map((item) => <li key={item} className="flex gap-2 text-[9.5px] leading-4 text-mist-400"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-electric-400/70" />{item}</li>)}
                    </ul>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3.5">
                  <h4 className="flex items-center gap-1.5 text-[10px] font-medium text-mist-200"><CheckCircle size={12} className="text-mint-400" /> Recommended next steps</h4>
                  <ol className="mt-2.5 space-y-2">
                    {lead.assessment.nextSteps.map((item, index) => <li key={item} className="flex gap-2 text-[9.5px] leading-4 text-mist-400"><span className="font-mono text-[8px] text-mist-600">0{index + 1}</span>{item}</li>)}
                  </ol>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-white/[0.06] pt-3">
                  {canAi && <button type="button" className="btn btn-secondary btn-sm" onClick={() => run(() => rerunLeadAssessment(lead.id), "Assessment recalculated. The new score and reasoning are now stored with the lead.")}><Robot size={12} /> Reassess</button>}
                  {canAi && <button type="button" className="btn btn-secondary btn-sm" onClick={() => run(() => generateOutreachDraft(lead.id), "Follow-up draft created and queued for human approval. No message has been sent.")}><Sparkle size={12} /> Draft follow-up</button>}
                  <span className="ml-auto self-center text-[8.5px] text-mist-600">Human review required · {lead.assessment.model ?? "v1.4 weighted model"}</span>
                </div>
              </div>
            )}

            {tab === "brief" && (
              <div className="p-4">
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3.5">
                    <h3 className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-mist-500">Contact</h3>
                    <div className="mt-3 space-y-2.5">
                      <div className="text-[11px] text-mist-200">{lead.contact.name}</div>
                      <a href={`mailto:${lead.contact.email}`} className="flex items-center gap-2 text-[10px] text-electric-300"><EnvelopeSimple size={12} />{lead.contact.email}</a>
                      <a href={`tel:${lead.contact.phone}`} className="flex items-center gap-2 text-[10px] text-mist-400"><Phone size={12} />{lead.contact.phone}</a>
                      {lead.contact.website && <a href={lead.contact.website} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-[10px] text-mist-400"><Globe size={12} />{lead.contact.website}</a>}
                      <div className="flex items-center gap-2 text-[10px] text-mist-400"><MapPin size={12} />{lead.contact.country}</div>
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3.5">
                    <h3 className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-mist-500">Business</h3>
                    <div className="mt-3 space-y-2 text-[10px] text-mist-400">
                      <div><span className="text-mist-600">Industry:</span> {lead.business.industry}</div>
                      <div><span className="text-mist-600">Size:</span> {lead.business.size}</div>
                      <div><span className="text-mist-600">Stage:</span> {lead.business.stage}</div>
                      <div><span className="text-mist-600">Systems:</span> {lead.business.systems}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3.5">
                  <h3 className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-mist-500">Challenge as submitted</h3>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {[
                      { label: "Problem", value: lead.challenge.problem },
                      { label: "Current process", value: lead.challenge.currentProcess },
                      { label: "What is not working", value: lead.challenge.notWorking },
                      { label: "Success", value: lead.challenge.success },
                    ].map((item) => (
                      <div key={item.label}>
                        <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div>
                        <p className="mt-1 text-[10px] leading-5 text-mist-300">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Services</div>
                    <div className="mt-2 flex flex-wrap gap-1">{lead.services.map((service) => <span key={service} className="rounded-full border border-white/10 px-2 py-0.5 text-[8.5px] text-mist-400">{SERVICE_REQUIREMENTS[service]?.label ?? service}</span>)}</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Budget and timeline</div>
                    <div className="mt-2 space-y-1 text-[9.5px] text-mist-400"><div>{budgetLabel}</div><div>{lead.budget.start}</div><div>{lead.budget.delivery}</div></div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3.5">
                    <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Meeting preference</div>
                    <div className="mt-2 text-[9.5px] text-mist-400">{lead.meeting.preference}</div>
                    {lead.meeting.notes && <p className="mt-1 text-[9px] leading-4 text-mist-500">{lead.meeting.notes}</p>}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5"><span className="chip text-[9px]">Source: {lead.source}</span>{lead.tags.map((tag) => <span key={tag} className="chip text-[9px]">{tag}</span>)}<span className="chip text-[9px]">{lead.consent ? "Consent recorded" : "Consent missing"}</span></div>
              </div>
            )}

            {tab === "activity" && (
              <div className="p-4">
                {canWrite && (
                  <div className="mb-4 rounded-lg border border-white/[0.07] bg-white/[0.015] p-3">
                    <label htmlFor="lead-note" className="field-label">Add an internal note</label>
                    <textarea id="lead-note" value={note} onChange={(e) => setNote(e.target.value)} className="textarea min-h-[80px] text-[11px]" placeholder="Record a decision, call outcome or next action. Internal only." />
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[8.5px] text-mist-600">Visible to authorised team members only.</span>
                      <button type="button" className="btn btn-primary btn-sm" disabled={!note.trim()} onClick={() => { try { addLeadNote(lead.id, note); setNote(""); setFeedback({ tone: "success", text: "Note added to the lead record." }); } catch (error) { setFeedback({ tone: "error", text: error instanceof Error ? error.message : "Could not add note." }); } }}>Save note</button>
                    </div>
                  </div>
                )}
                <div className="space-y-2">
                  {lead.notes.length === 0 && <div className="py-8 text-center text-[10.5px] text-mist-500">No notes yet. Record the first contact outcome.</div>}
                  {lead.notes.map((entry) => (
                    <div key={entry.id} className="flex gap-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
                      <Avatar name={entry.author} className="h-7 w-7 text-[8px]" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-medium text-mist-200">{entry.author}</span>
                          <span className="rounded bg-white/[0.05] px-1 py-0.5 font-mono text-[7px] uppercase tracking-[0.08em] text-mist-600">{entry.kind}</span>
                          <span className="ml-auto text-[8px] text-mist-600">{formatDateTime(entry.createdAt)}</span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-line text-[10px] leading-5 text-mist-400">{entry.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-3">
          <Panel title="Opportunity controls" description="Changes are logged to the audit trail">
            <div className="space-y-3">
              <div>
                <label className="field-label">Status</label>
                {canWrite ? (
                  <Select value={lead.status} onChange={(value) => run(() => updateLeadStatus(lead.id, value as typeof lead.status), "Lead status updated.")} options={STATUS_OPTIONS} label="Lead status" className="[&>select]:h-9" />
                ) : <div><StatusBadge status={lead.status} /><span className="ml-2 text-[9px] text-mist-600">Read-only role</span></div>}
              </div>
              <div>
                <label className="field-label">Owner</label>
                {canWrite ? (
                  <Select value={lead.owner} onChange={(value) => run(() => assignLead(lead.id, value), "Lead owner updated.")} options={ownerOptions} label="Lead owner" className="[&>select]:h-9" />
                ) : <span className="text-[10px] text-mist-400">{lead.owner}</span>}
              </div>
              <div>
                <label htmlFor="follow-up" className="field-label">Follow-up date</label>
                <div className="flex gap-2">
                  <input id="follow-up" type="date" value={followUp || (lead.followUpAt ? lead.followUpAt.slice(0, 10) : "")} onChange={(e) => setFollowUp(e.target.value)} className="input h-9 py-0 text-[10.5px]" disabled={!canWrite} />
                  {canWrite && <button type="button" className="btn btn-secondary btn-sm h-9" onClick={() => run(() => scheduleFollowUp(lead.id, new Date(followUp || lead.followUpAt || Date.now()).toISOString()), "Follow-up scheduled.")}>Save</button>}
                </div>
              </div>
              {canClients && (
                <div className="border-t border-white/[0.06] pt-3">
                  <button type="button" className="btn btn-secondary btn-sm w-full" onClick={() => {
                    if (!window.confirm("Convert this lead into a client record? This will mark the lead as won.")) return;
                    run(() => convertLeadToClient(lead.id), "Lead converted to a client record and marked as won.");
                  }}><UserSwitch size={13} /> Convert to client</button>
                </div>
              )}
            </div>
          </Panel>

          <Panel title="Linked proposals" description={`${linkedProposals.length} proposal${linkedProposals.length === 1 ? "" : "s"} created from this lead`} action={<Link to="/admin/proposals" className="text-[9px] text-electric-300">All</Link>}>
            {linkedProposals.length === 0 ? (
              <div className="py-4 text-center">
                <p className="text-[9.5px] text-mist-500">No proposal created yet.</p>
                {canPropose && <button type="button" className="btn btn-primary btn-sm mt-3" onClick={() => { try { const proposal = createProposalFromLead(lead.id); navigate(`/admin/proposals?proposal=${proposal.id}`); } catch (error) { setFeedback({ tone: "error", text: error instanceof Error ? error.message : "Could not create proposal." }); } }}>Create draft</button>}
              </div>
            ) : (
              <div className="space-y-2">
                {linkedProposals.map((proposal) => (
                  <Link key={proposal.id} to={`/admin/proposals?proposal=${proposal.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 transition hover:bg-white/[0.03]">
                    <div className="min-w-0"><div className="truncate text-[10px] text-mist-200">{proposal.ref}</div><div className="mt-0.5 text-[8.5px] text-mist-500">{money(proposal.amount, proposal.currency)}</div></div>
                    <StatusBadge status={proposal.status} className="scale-90" />
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          {conciergeConversation && (
            <Panel title="AI Concierge conversation" description="Captured through the public website assistant" action={<Link to={`/admin/concierge?tab=conversations&conversation=${conciergeConversation.id}`} className="text-[9px] text-electric-300">Open transcript</Link>}>
              <div className="flex items-center gap-2 text-[9px] text-mist-500"><Sparkle size={12} className="text-royal-400" /> {conciergeConversation.messages.length} messages · {conciergeConversation.page}</div>
              <p className="mt-2 line-clamp-4 text-[9.5px] leading-4 text-mist-400">{conciergeConversation.summary || "No summary stored."}</p>
              <div className="mt-2 flex items-center gap-2 text-[8.5px] text-mist-600"><span>Status: {conciergeConversation.status}</span><span>·</span><span>{conciergeConversation.feedback ?? "No feedback"}</span></div>
            </Panel>
          )}

          <Panel title="Next action" description="A clear next step reduces pipeline leakage">
            {lead.followUpAt ? (
              <div className="flex items-start gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.03] text-mist-400"><CalendarBlank size={14} /></span>
                <div>
                  <div className={`text-[10.5px] ${isOverdue ? "text-rose-400" : "text-mist-200"}`}>{isOverdue ? "Overdue" : "Scheduled"}</div>
                  <div className="mt-0.5 text-[9.5px] text-mist-500">{formatDate(lead.followUpAt)}</div>
                </div>
              </div>
            ) : <p className="text-[9.5px] text-amber-400">No follow-up scheduled. Set one to keep the opportunity visible.</p>}
            <div className="mt-3 flex gap-2">
              <a href={`mailto:${lead.contact.email}?subject=${encodeURIComponent(`Following up on your enquiry (${lead.ref})`)}`} className="btn btn-secondary btn-sm flex-1">Email</a>
              <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm flex-1">WhatsApp</a>
            </div>
          </Panel>

          <div className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
            <div className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600"><Robot size={10} /> Guardrails</div>
            <p className="mt-1.5 text-[8.5px] leading-4 text-mist-500">AI assessments explain scores and cannot reject a prospect automatically. External messages, proposals and pricing require human approval.</p>
            {currentUser() && <div className="mt-2 text-[8px] text-mist-600">Signed in as {currentUser()?.name} · {currentUser()?.role}</div>}
          </div>
        </div>
      </div>
    </>
  );
}
