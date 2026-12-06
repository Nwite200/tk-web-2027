import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CheckCircle, Clock, FileText, LockKey, Robot, Sparkle, X } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Avatar, Modal, Panel, ProgressBar, ScoreBadge, Toggle } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { can, resolveApproval, updateAgent, useCurrentUser, useDb } from "../../lib/store";
import { aiPriorityInsights } from "../../lib/metrics";
import { formatDateTime, relativeTime } from "../../lib/utils";
import type { AgentId } from "../../lib/types";
import { usePageMeta } from "../../lib/seo";

const AGENT_ICONS: Record<AgentId, string> = {
  "lead-intelligence": "LI",
  "business-development": "BD",
  "proposal-assistant": "PA",
  "project-intelligence": "PI",
  "management-intelligence": "MI",
  "content-assistant": "CA",
};

export function AiIntelligencePage() {
  usePageMeta("AI lead intelligence", "AI-assisted lead assessment, approvals and agent governance.");
  const db = useDb();
  const user = useCurrentUser();
  const [selectedApproval, setSelectedApproval] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");
  const canApprove = can(user?.role, "ai:approve");
  const canManage = can(user?.role, "settings:manage");
  const approval = db.approvals.find((item) => item.id === selectedApproval);
  const pending = db.approvals.filter((item) => item.status === "pending");
  const resolved = db.approvals.filter((item) => item.status !== "pending").slice(0, 5);
  const activeLeads = db.leads.filter((lead) => !["won", "lost"].includes(lead.status)).sort((a, b) => b.score - a.score);
  const insights = aiPriorityInsights(db);
  const highPriority = activeLeads.filter((lead) => lead.score >= 78);

  const resolve = (decision: "approved" | "rejected") => {
    if (!approval) return;
    try {
      resolveApproval(approval.id, decision, note);
      setFeedback(decision === "approved" ? "Approval recorded. The proposal or draft may now proceed under the approved policy." : "Draft rejected. No external action has been taken.");
      setSelectedApproval(null);
      setNote("");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not resolve approval.");
    }
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Intelligence"
        title="AI lead intelligence"
        description="Transparent assessment, agent governance and a human approval queue. AI prepares; authorised people decide."
        actions={<Link to="/admin/settings" className="btn btn-secondary btn-sm">AI configuration</Link>}
      />

      {feedback && <div className="mb-4 flex items-start gap-2 rounded-lg border border-mint-400/20 bg-mint-400/[0.06] p-3 text-[10px] text-mist-300"><CheckCircle size={14} className="mt-0.5 text-mint-400" />{feedback}</div>}

      <div className="mb-3 flex flex-col gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.04] p-4 md:flex-row md:items-center">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-amber-400"><Robot size={17} /></span>
        <div className="flex-1">
          <div className="text-[11px] font-medium text-mist-100">Provider narrative is not configured</div>
          <p className="mt-0.5 text-[9.5px] leading-4 text-mist-500">Lead scoring is fully operational using the hosted transparent rule engine. Generated narratives, proposal prose and report summaries require a server-side AI provider key. No connection is simulated.</p>
        </div>
        <Link to="/admin/settings" className="text-[9.5px] text-amber-400 hover:text-white">Configuration requirements →</Link>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Priority opportunities" value={String(highPriority.length)} hint="Score 78 or above" tone="mint" icon={<Sparkle size={13} />} />
        <AdminStat label="Awaiting approval" value={String(pending.length)} hint="Human decisions required" tone="amber" icon={<Clock size={13} />} />
        <AdminStat label="Enabled agents" value={String(db.agents.filter((agent) => agent.enabled).length)} hint={`${db.agents.length} configured in total`} tone="violet" icon={<Robot size={13} />} />
        <AdminStat label="Average active score" value={String(activeLeads.length ? Math.round(activeLeads.reduce((sum, lead) => sum + lead.score, 0) / activeLeads.length) : 0)} hint="Across active enquiries" tone="blue" icon={<Sparkle size={13} />} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.15fr_1fr]">
        <Panel title="Approval queue" description="External messages, pricing and proposal actions require a named human decision" action={<span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-0.5 font-mono text-[8px] text-amber-400">{pending.length} pending</span>}>
          {pending.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle size={24} className="mx-auto text-mint-400" weight="duotone" />
              <p className="mt-3 text-[11px] text-mist-300">The approval queue is clear.</p>
              <p className="mt-1 text-[9.5px] text-mist-500">AI drafts remain internal until an authorised reviewer approves them.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {pending.map((item) => (
                <div key={item.id} className="rounded-lg border border-white/[0.07] bg-white/[0.018] p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-royal-500/10 px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-[0.1em] text-royal-400">{item.type}</span>
                    <span className="text-[10px] font-medium text-mist-100">{item.title}</span>
                    <span className="ml-auto font-mono text-[8px] text-mist-600">{relativeTime(item.createdAt)}</span>
                  </div>
                  <p className="mt-2 text-[9.5px] leading-4 text-mist-500">{item.detail}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[8.5px] text-mist-600">Requested by {item.requestedBy}</span>
                    <button type="button" onClick={() => { setSelectedApproval(item.id); setNote(""); }} className="btn btn-secondary btn-sm h-7 text-[9px]">{canApprove ? "Review" : "View"} <ArrowUpRight size={10} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
          {resolved.length > 0 && (
            <div className="mt-4 border-t border-white/[0.06] pt-3">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Recent decisions</div>
              <div className="mt-2 space-y-1.5">
                {resolved.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-[9px]">
                    <StatusBadge status={item.status} className="scale-[0.8]" />
                    <span className="truncate text-mist-400">{item.title}</span>
                    <span className="ml-auto shrink-0 text-mist-600">{item.reviewedBy}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Priority leads" description="Highest-scoring active opportunities" action={<Link to="/admin/leads" className="text-[9px] text-electric-300">All leads</Link>}>
          <div className="space-y-2">
            {activeLeads.slice(0, 6).map((lead) => (
              <Link key={lead.id} to={`/admin/leads/${lead.id}`} className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 transition hover:bg-white/[0.03]">
                <Avatar name={lead.contact.company || lead.contact.name} className="h-7 w-7 text-[8px]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[10px] font-medium text-mist-200">{lead.contact.company || lead.contact.name}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[8px] text-mist-600"><span>{lead.classification.replace(" opportunity", "")}</span><span>·</span><span>{lead.status}</span></div>
                </div>
                <div className="w-16"><ProgressBar value={lead.score} tone={lead.score >= 78 ? "mint" : "electric"} /></div>
                <ScoreBadge score={lead.score} />
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Agent permissions" description="Capabilities are configurable. Approval requirements cannot be bypassed by an agent.">
          <div className="space-y-2">
            {db.agents.map((agent) => (
              <div key={agent.id} className="rounded-lg border border-white/[0.06] bg-white/[0.015] p-3">
                <div className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-royal-400/20 bg-royal-500/[0.08] font-mono text-[9px] text-royal-400">{AGENT_ICONS[agent.id]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[10.5px] font-medium text-mist-100">{agent.name}</span><span className="rounded bg-white/[0.05] px-1 py-0.5 font-mono text-[7px] uppercase tracking-[0.08em] text-mist-500">{agent.enabled ? "enabled" : "disabled"}</span></div>
                    <p className="mt-1 text-[9px] leading-4 text-mist-500">{agent.purpose}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[8.5px] text-mist-600">
                      <span className="flex items-center gap-1">{agent.requiresApproval ? <LockKey size={10} className="text-amber-400" /> : <Check size={10} className="text-mint-400" />}{agent.requiresApproval ? "Approval required" : "Internal output only"}</span>
                      <span>Autonomy: {agent.autonomy.replace(/-/g, " ")}</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <label className="flex items-center gap-1.5 text-[7.5px] uppercase tracking-[0.08em] text-mist-600">
                      Enabled
                      <Toggle
                        checked={agent.enabled}
                        disabled={!canManage}
                        label={`Toggle ${agent.name}`}
                        onChange={(value) => {
                          try { updateAgent(agent.id, { enabled: value }); setFeedback(`${agent.name} ${value ? "enabled" : "disabled"}.`); }
                          catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update agent."); }
                        }}
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-[7.5px] uppercase tracking-[0.08em] text-mist-600">
                      Approval
                      <Toggle
                        checked={agent.requiresApproval}
                        disabled={!canManage}
                        label={`Require approval for ${agent.name}`}
                        onChange={(value) => {
                          try { updateAgent(agent.id, { requiresApproval: value }); setFeedback(`${agent.name}: human approval ${value ? "required" : "optional under policy"}.`); }
                          catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update agent."); }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {!canManage && <p className="mt-3 text-[8.5px] text-mist-600">Your role can view agent configuration but cannot change it.</p>}
        </Panel>

        <div className="space-y-3">
          <Panel title="Signals requiring attention" description="Generated from current authorised records">
            <div className="space-y-2">
              {insights.map((insight, index) => (
                <Link key={index} to={insight.leadId ? `/admin/leads/${insight.leadId}` : "/admin/leads"} className="block rounded-lg border border-white/[0.06] bg-white/[0.015] p-2.5 transition hover:bg-white/[0.03]">
                  <div className="flex items-start gap-2">
                    <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${insight.tone === "danger" ? "bg-rose-400" : insight.tone === "warning" ? "bg-amber-400" : insight.tone === "success" ? "bg-mint-400" : "bg-electric-300"}`} />
                    <div><div className="text-[9.5px] font-medium text-mist-200">{insight.title}</div><div className="mt-0.5 text-[8.5px] leading-4 text-mist-500">{insight.detail}</div></div>
                  </div>
                </Link>
              ))}
            </div>
          </Panel>

          <Panel title="Governance rules" description="Applied to every agent action">
            <ul className="space-y-2">
              {[
                "No prospect is automatically rejected by a score.",
                "Pricing, external messages, publishing and financial actions need approval.",
                "Provider credentials remain server-side and are never exposed to the browser.",
                "Every AI run and approval is written to the audit log.",
                "Agent output is grounded in authorised records; missing facts must be stated, not invented.",
              ].map((rule) => (
                <li key={rule} className="flex gap-2 text-[9px] leading-4 text-mist-400"><Check size={11} className="mt-0.5 shrink-0 text-mint-400" />{rule}</li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Panel className="mt-3" title="AI activity and audit trail" description="Recent agent-assisted actions" noPadding>
        <div className="divide-y divide-white/[0.045]">
          {db.audit.filter((entry) => entry.action.includes("ai.") || entry.action.includes("approval") || entry.action.includes("proposal")).slice(0, 8).map((entry) => (
            <div key={entry.id} className="flex items-start gap-3 px-4 py-2.5">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-royal-400" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-[8.5px] text-royal-400">{entry.action}</span><span className="text-[9.5px] text-mist-300">{entry.target}</span></div>
                {entry.meta && <div className="mt-0.5 text-[8.5px] text-mist-600">{entry.meta}</div>}
              </div>
              <div className="shrink-0 text-right"><div className="text-[8.5px] text-mist-500">{entry.actor}</div><div className="mt-0.5 font-mono text-[7.5px] text-mist-600">{formatDateTime(entry.at)}</div></div>
            </div>
          ))}
        </div>
      </Panel>

      <Modal open={Boolean(approval)} onClose={() => setSelectedApproval(null)} title={approval?.title ?? "Approval"} width="max-w-2xl">
        {approval && (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-royal-500/10 px-2 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-royal-400">{approval.type}</span>
              <StatusBadge status={approval.status} />
              <span className="ml-auto text-[9px] text-mist-500">{formatDateTime(approval.createdAt)}</span>
            </div>
            <p className="mt-3 text-[11px] leading-5 text-mist-300">{approval.detail}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3"><div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Requested by</div><div className="mt-1 text-[10px] text-mist-200">{approval.requestedBy}</div></div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3"><div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Linked record</div><div className="mt-1 text-[10px] text-mist-200">{approval.proposalId ?? approval.leadId ?? "None"}</div></div>
            </div>
            {approval.payload && (
              <div className="mt-3">
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Draft content</div>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-white/[0.07] bg-ink-950/60 p-4 text-[10px] leading-5 text-mist-300">{approval.payload}</pre>
              </div>
            )}
            {approval.status === "pending" && canApprove && (
              <>
                <div className="mt-4">
                  <label htmlFor="approval-note" className="field-label">Review note <span className="font-normal text-mist-600">(optional but recommended)</span></label>
                  <textarea id="approval-note" className="textarea min-h-[80px] text-[11px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Record the basis for your decision. This is stored in the audit trail." />
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={() => resolve("approved")} className="btn btn-primary btn-sm"><Check size={13} /> Approve</button>
                  <button type="button" onClick={() => resolve("rejected")} className="btn btn-secondary btn-sm"><X size={13} /> Reject</button>
                  <span className="ml-auto self-center text-[8.5px] text-mist-600">No external message is sent automatically.</span>
                </div>
              </>
            )}
            {approval.status !== "pending" && (
              <div className="mt-4 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3 text-[9.5px] text-mist-400">Resolved by {approval.reviewedBy} on {approval.reviewedAt ? formatDateTime(approval.reviewedAt) : "—"}. {approval.reviewNote}</div>
            )}
            {!canApprove && approval.status === "pending" && <p className="mt-4 text-[9px] text-amber-400">Your role can view this approval but cannot resolve it.</p>}
          </div>
        )}
      </Modal>
    </>
  );
}
