import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle, DownloadSimple, FileText, Plus, Printer, PaperPlaneTilt, ShieldCheck, WarningCircle } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Avatar, Modal, Panel, ScoreBadge, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { can, createProposalFromLead, markProposalSent, submitProposalForApproval, updateProposalStatus, useCurrentUser, useDb } from "../../lib/store";
import { formatDate, money, downloadFile } from "../../lib/utils";
import { proposalValueNgn } from "../../lib/metrics";
import type { Proposal } from "../../lib/types";

const FILTERS = [
  { value: "all", label: "All proposals" },
  { value: "draft", label: "Draft" },
  { value: "pending-approval", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "sent", label: "Sent" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
];

function proposalText(proposal: Proposal, clientName: string) {
  return [
    `TK SOFTWARE SOLUTIONS`,
    `Proposal ${proposal.ref}`,
    ``,
    `Title: ${proposal.title}`,
    `Prepared for: ${clientName}`,
    `Prepared by: ${proposal.preparedBy}`,
    `Date: ${formatDate(proposal.createdAt, { day: "numeric", month: "long", year: "numeric" })}`,
    `Valid until: ${formatDate(proposal.validUntil, { day: "numeric", month: "long", year: "numeric" })}`,
    ``,
    `INVESTMENT`,
    `${money(proposal.amount, proposal.currency)} (starting scope; final terms in the signed agreement)`,
    ``,
    `SCOPE`,
    ...proposal.scope.map((item, index) => `${index + 1}. ${item}`),
    ``,
    `TERMS`,
    `- Prices exclude VAT, third-party hosting, licences and usage-based AI costs unless stated.`,
    `- Scope changes are handled through a written change request.`,
    `- A signed proposal or statement of work governs the engagement.`,
    `- AI-assisted content requires human approval and does not constitute a guarantee of outcome.`,
    ``,
    `This document is a demonstration export from the local environment.`,
  ].join("\n");
}

export function ProposalsPage() {
  const db = useDb();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(params.get("proposal"));
  const [createOpen, setCreateOpen] = useState(false);
  const [leadId, setLeadId] = useState("");
  const [feedback, setFeedback] = useState("");
  const canWrite = can(user?.role, "proposals:write");
  const canApprove = can(user?.role, "ai:approve");
  const canFinance = can(user?.role, "finance:write");

  const proposals = useMemo(() => db.proposals.filter((proposal) => filter === "all" || proposal.status === filter), [db.proposals, filter]);
  const selected = db.proposals.find((proposal) => proposal.id === selectedId) ?? proposals[0] ?? db.proposals[0];
  const linkedLead = selected?.leadId ? db.leads.find((lead) => lead.id === selected.leadId) : undefined;
  const client = selected ? (selected.clientId ? db.clients.find((item) => item.id === selected.clientId) : undefined) ?? (linkedLead ? { name: linkedLead.contact.company, contactName: linkedLead.contact.name, contactEmail: linkedLead.contact.email } : undefined) : undefined;

  const totalValue = db.proposals.filter((p) => !["declined", "draft"].includes(p.status)).reduce((sum, p) => sum + proposalValueNgn(p), 0);
  const accepted = db.proposals.filter((p) => p.status === "accepted").reduce((sum, p) => sum + proposalValueNgn(p), 0);
  const pending = db.proposals.filter((p) => p.status === "pending-approval").length;

  const action = (fn: () => void, message: string) => {
    try { fn(); setFeedback(message); } catch (error) { setFeedback(error instanceof Error ? error.message : "Action failed."); }
  };

  const print = () => {
    if (!selected) return;
    const win = window.open("", "_blank", "width=800,height=900");
    if (!win) { setFeedback("Popup blocked. Use the download export instead."); return; }
    win.document.write(`<html><head><title>${selected.ref}</title><style>body{font-family:Helvetica,Arial,sans-serif;color:#111;padding:48px;line-height:1.6;max-width:720px;margin:0 auto}h1{font-size:22px;margin:0}p{font-size:12px}pre{font-family:Helvetica,Arial,sans-serif;white-space:pre-wrap;font-size:12px}</style></head><body><pre>${proposalText(selected, client?.name ?? "Client").replace(/</g, "&lt;")}</pre></body></html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Growth"
        title="Proposals & quotations"
        description="Draft, review and approve commercial proposals. AI can help prepare scope, but pricing and external sending require human authority."
        actions={
          <>
            <Link to="/admin/ai-intelligence" className="btn btn-secondary btn-sm">Approval queue <span className="rounded-full bg-amber-400/15 px-1.5 text-[9px] text-amber-400">{pending}</span></Link>
            {canWrite && <button type="button" onClick={() => setCreateOpen(true)} className="btn btn-primary btn-sm"><Plus size={13} /> New proposal</button>}
          </>
        }
      />

      {feedback && <div className="mb-4 flex items-start gap-2 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">{feedback}<button type="button" onClick={() => setFeedback("")} className="ml-auto text-[8px] uppercase tracking-[0.1em] text-mist-600">Dismiss</button></div>}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Total proposals" value={String(db.proposals.length)} hint="All records" tone="blue" icon={<FileText size={13} />} />
        <AdminStat label="Active value" value={money(totalValue, "NGN", true)} hint="Excludes draft and declined" tone="violet" icon={<FileText size={13} />} />
        <AdminStat label="Accepted" value={money(accepted, "NGN", true)} hint="Recorded commercial wins" tone="mint" icon={<CheckCircle size={13} />} />
        <AdminStat label="Awaiting approval" value={String(pending)} hint="Human decision required" tone="amber" icon={<ShieldCheck size={13} />} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button key={item.value} type="button" onClick={() => setFilter(item.value)} className={`rounded-full border px-3 py-1.5 text-[10px] transition ${filter === item.value ? "border-electric-400/35 bg-electric-500/10 text-white" : "border-white/10 bg-white/[0.02] text-mist-500 hover:text-white"}`}>
            {item.label}
            <span className="ml-1.5 font-mono text-[8px] text-mist-600">{item.value === "all" ? db.proposals.length : db.proposals.filter((p) => p.status === item.value).length}</span>
          </button>
        ))}
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1fr_1.1fr]">
        <Panel noPadding className="self-start">
          <div className="divide-y divide-white/[0.05]">
            {proposals.map((proposal) => {
              const proposalLead = proposal.leadId ? db.leads.find((lead) => lead.id === proposal.leadId) : undefined;
              const proposalClient = proposal.clientId ? db.clients.find((item) => item.id === proposal.clientId) : undefined;
              return (
                <button key={proposal.id} type="button" onClick={() => setSelectedId(proposal.id)} className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition ${selected?.id === proposal.id ? "bg-white/[0.035]" : "hover:bg-white/[0.02]"}`}>
                  <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${selected?.id === proposal.id ? "border-electric-400/25 bg-electric-500/10 text-electric-300" : "border-white/10 bg-white/[0.03] text-mist-500"}`}><FileText size={14} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[9px] text-mist-400">{proposal.ref}</span><StatusBadge status={proposal.status} className="scale-[0.85]" /></div>
                    <div className="mt-1 truncate text-[11px] font-medium text-mist-100">{proposal.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[8.5px] text-mist-500"><span>{proposalClient?.name ?? proposalLead?.contact.company ?? "Prospect"}</span><span>·</span><span>{formatDate(proposal.createdAt)}</span></div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-[11px] text-mist-100">{money(proposal.amount, proposal.currency, true)}</div>
                    {proposal.leadId && <div className="mt-1"><ScoreBadge score={db.leads.find((lead) => lead.id === proposal.leadId)?.score ?? 0} /></div>}
                  </div>
                </button>
              );
            })}
            {proposals.length === 0 && <div className="px-4 py-10 text-center text-[10.5px] text-mist-500">No proposals match this filter.</div>}
          </div>
        </Panel>

        {selected ? (
          <Panel
            title={`Proposal ${selected.ref}`}
            description={client ? `Prepared for ${client.name}` : "Internal draft"}
            action={<StatusBadge status={selected.status} />}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[15px] font-medium leading-snug text-white">{selected.title}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-mist-500"><span>Prepared by {selected.preparedBy}</span><span>·</span><span>Valid until {formatDate(selected.validUntil)}</span></div>
              </div>
              {client && <Avatar name={client.name} className="h-9 w-9 text-[9px]" />}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-electric-400/15 bg-electric-500/[0.05] p-4">
              <div>
                <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-mist-600">Proposed investment</div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-white">{money(selected.amount, selected.currency)}</div>
              </div>
              <span className="text-[8.5px] text-mist-500">Starting scope<br />excl. taxes and third-party costs</span>
            </div>

            <div className="mt-4">
              <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-mist-600">Scope included</div>
              <ul className="mt-2.5 space-y-2">
                {selected.scope.map((item) => (
                  <li key={item} className="flex gap-2 text-[10px] leading-4 text-mist-300"><CheckCircle size={11} className="mt-0.5 shrink-0 text-mint-400" />{item}</li>
                ))}
              </ul>
            </div>

            {selected.approval && (
              <div className="mt-4 rounded-lg border border-mint-400/20 bg-mint-400/[0.05] p-3">
                <div className="flex items-center gap-1.5 text-[9.5px] font-medium text-mint-400"><ShieldCheck size={12} /> Approved by {selected.approval.approvedBy}</div>
                <div className="mt-1 text-[8.5px] text-mist-500">{formatDate(selected.approval.approvedAt)} · {selected.approval.note || "No note provided."}</div>
              </div>
            )}

            {selected.status === "pending-approval" && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] p-3 text-[9.5px] leading-4 text-mist-400">
                <WarningCircle size={13} className="mt-0.5 shrink-0 text-amber-400" />
                This proposal is waiting for a human approval decision. It cannot be marked as sent until approved.
                <Link to="/admin/ai-intelligence" className="ml-auto shrink-0 text-amber-400">Review</Link>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/[0.06] pt-4">
              {canWrite && selected.status === "draft" && <button type="button" className="btn btn-primary btn-sm" onClick={() => action(() => submitProposalForApproval(selected.id), "Proposal submitted for human approval.")}><ShieldCheck size={13} /> Submit for approval</button>}
              {canApprove && selected.status === "approved" && <button type="button" className="btn btn-primary btn-sm" onClick={() => action(() => markProposalSent(selected.id), "Proposal marked as sent. External delivery is manual because no email provider is configured.")}><PaperPlaneTilt size={13} /> Mark as sent</button>}
              {canFinance && ["sent", "approved"].includes(selected.status) && <button type="button" className="btn btn-secondary btn-sm" onClick={() => action(() => updateProposalStatus(selected.id, "accepted"), "Proposal recorded as accepted.")}><CheckCircle size={13} /> Record accepted</button>}
              <button type="button" className="btn btn-secondary btn-sm" onClick={print}><Printer size={13} /> Print / PDF</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadFile(`${selected.ref}.txt`, proposalText(selected, client?.name ?? "Client"))}><DownloadSimple size={13} /> Export</button>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
              <span className="text-[8.5px] text-mist-600">Human approval is required before external sending.</span>
              {canWrite && ["draft", "pending-approval"].includes(selected.status) && <button type="button" className="text-[8.5px] text-rose-400 hover:text-rose-300" onClick={() => action(() => updateProposalStatus(selected.id, "draft"), "Proposal returned to draft.")}>Return to draft</button>}
            </div>
          </Panel>
        ) : (
          <Panel><div className="py-20 text-center text-[10.5px] text-mist-500">No proposals yet. Create one from a lead.</div></Panel>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a proposal draft" width="max-w-lg">
        <div>
          <label htmlFor="proposal-lead" className="field-label">Select a lead</label>
          <Select
            label="Lead"
            value={leadId}
            onChange={setLeadId}
            options={[{ value: "", label: "Choose an active lead" }, ...db.leads.filter((lead) => !["won", "lost"].includes(lead.status)).map((lead) => ({ value: lead.id, label: `${lead.contact.company || lead.contact.name} · ${lead.score}/100` }))]}
            className="[&>select]:h-10"
          />
          <p className="field-hint">The draft is generated from the lead's requested services and indicative budget. Review scope and pricing before submitting for approval.</p>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={!leadId}
              className="btn btn-primary btn-sm"
              onClick={() => {
                try {
                  const proposal = createProposalFromLead(leadId);
                  setCreateOpen(false);
                  setSelectedId(proposal.id);
                  setFeedback("Proposal draft created. Review the scope and amount before submitting for approval.");
                  navigate(`/admin/proposals?proposal=${proposal.id}`, { replace: true });
                } catch (error) {
                  setFeedback(error instanceof Error ? error.message : "Could not create proposal.");
                }
              }}
            >
              Create draft <ArrowRight size={12} />
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCreateOpen(false)}>Cancel</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
