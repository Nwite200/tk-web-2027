import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Briefcase, Export, UsersThree } from "@phosphor-icons/react";
import { AdminPageHeader, Avatar, Modal, Panel, ScoreBadge, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { useDb, updateLeadStatus, useCurrentUser, can } from "../../lib/store";
import { formatDate, money } from "../../lib/utils";
import { leadValue } from "../../lib/metrics";
import type { Lead, LeadStatus } from "../../lib/types";

const PIPELINE: { key: LeadStatus; label: string; tone: string }[] = [
  { key: "new", label: "New", tone: "bg-electric-400" },
  { key: "contacted", label: "Contacted", tone: "bg-cyan-400" },
  { key: "qualified", label: "Qualified", tone: "bg-royal-400" },
  { key: "proposal", label: "Proposal", tone: "bg-amber-400" },
  { key: "won", label: "Won", tone: "bg-mint-400" },
];

const NEXT: Record<string, LeadStatus | null> = { new: "contacted", contacted: "qualified", qualified: "proposal", proposal: "won", won: null };

export function CrmPage() {
  const db = useDb();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const canWrite = can(user?.role, "leads:write");
  const client = db.clients.find((item) => item.id === selectedClient);

  const move = (lead: Lead, target: LeadStatus) => {
    try { updateLeadStatus(lead.id, target); } catch (error) { window.alert(error instanceof Error ? error.message : "Could not update status."); }
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Growth"
        title="CRM pipeline"
        description="A working view of opportunities by stage, with the client book underneath. Move a lead forward when the evidence supports it."
        actions={<Link to="/admin/leads" className="btn btn-primary btn-sm">Open lead list <ArrowRight size={13} /></Link>}
      />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-5">
        {PIPELINE.map((stage) => {
          const leads = db.leads.filter((lead) => lead.status === stage.key);
          return (
            <div key={stage.key} className="rounded-lg border border-white/[0.075] bg-white/[0.018] px-3.5 py-3">
              <div className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${stage.tone}`} /><span className="text-[9.5px] text-mist-500">{stage.label}</span></div>
              <div className="mt-1.5 flex items-baseline justify-between"><span className="text-lg font-semibold text-white">{leads.length}</span><span className="font-mono text-[8.5px] text-mist-600">{money(leads.reduce((sum, lead) => sum + leadValue(lead), 0), "NGN", true)}</span></div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 overflow-x-auto pb-2">
        <div className="grid min-w-[1050px] grid-cols-5 gap-2.5">
          {PIPELINE.map((stage) => {
            const leads = db.leads.filter((lead) => lead.status === stage.key);
            return (
              <div key={stage.key} className="rounded-xl border border-white/[0.06] bg-white/[0.012]">
                <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2.5">
                  <div className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${stage.tone}`} /><span className="text-[10px] font-medium text-mist-200">{stage.label}</span><span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[8px] text-mist-500">{leads.length}</span></div>
                  <span className="font-mono text-[8px] text-mist-600">{money(leads.reduce((sum, lead) => sum + leadValue(lead), 0), "NGN", true)}</span>
                </div>
                <div className="space-y-2 p-2">
                  {leads.map((lead) => {
                    const next = NEXT[lead.status];
                    return (
                      <div key={lead.id} className="rounded-lg border border-white/[0.07] bg-[#080726] p-3 transition hover:border-white/[0.14]">
                        <div className="flex items-start justify-between gap-2">
                          <button type="button" onClick={() => navigate(`/admin/leads/${lead.id}`)} className="min-w-0 text-left">
                            <div className="truncate text-[10.5px] font-medium text-mist-100">{lead.contact.company || lead.contact.name}</div>
                            <div className="mt-0.5 truncate text-[8.5px] text-mist-500">{lead.contact.name}</div>
                          </button>
                          <ScoreBadge score={lead.score} />
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full border border-white/10 px-1.5 py-0.5 text-[8px] text-mist-500">{lead.classification.replace(" opportunity", "")}</span>
                          <span className="font-mono text-[8px] text-mist-600">{money(leadValue(lead), "NGN", true)}</span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.05] pt-2">
                          <div className="flex items-center gap-1.5"><Avatar name={lead.owner} className="h-5 w-5 text-[6px]" /><span className="text-[8px] text-mist-500">{lead.owner.split(" ")[0]}</span></div>
                          {next && canWrite ? (
                            <button type="button" onClick={() => move(lead, next)} className="flex items-center gap-0.5 rounded px-1 py-0.5 text-[8px] text-electric-300 transition hover:bg-white/5 hover:text-white">
                              {next} <ArrowRight size={9} />
                            </button>
                          ) : (
                            <button type="button" onClick={() => navigate(`/admin/leads/${lead.id}`)} className="text-mist-600"><ArrowUpRight size={10} /></button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {leads.length === 0 && <div className="rounded-lg border border-dashed border-white/[0.08] px-3 py-8 text-center text-[8.5px] text-mist-600">No leads at this stage</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-3 xl:grid-cols-3">
        <Panel className="xl:col-span-2" noPadding title="Client book" description={`${db.clients.length} active and onboarding clients`} action={<span className="flex items-center gap-1.5 text-[9px] text-mist-500"><UsersThree size={12} /> {db.clients.filter((c) => c.status === "active").length} active</span>}>
          <div className="divide-y divide-white/[0.05]">
            {db.clients.map((client) => (
              <button key={client.id} type="button" onClick={() => setSelectedClient(client.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]">
                <Avatar name={client.name} className="h-8 w-8 text-[8px]" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[10.5px] font-medium text-mist-100">{client.name}</div>
                  <div className="mt-0.5 text-[8.5px] text-mist-500">{client.industry} · {client.country}</div>
                </div>
                <div className="hidden text-right sm:block">
                  <div className="font-mono text-[10px] text-mist-200">{money(client.arr, client.currency, true)}</div>
                  <div className="text-[8px] text-mist-600">annual revenue</div>
                </div>
                <div className="w-16">
                  <div className="flex justify-between text-[8px] text-mist-600"><span>Health</span><span>{client.health}%</span></div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.07]"><div className={`h-full rounded-full ${client.health >= 80 ? "bg-mint-400" : client.health >= 65 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${client.health}%` }} /></div>
                </div>
                <StatusBadge status={client.status} className="scale-90" />
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="CRM guardrails" description="Records that stay useful">
          <div className="space-y-2.5">
            {[
              "Every lead has an owner and a next action.",
              "Stage changes are recorded in the activity log.",
              "Client conversion creates a separate record; the lead is marked won.",
              "AI insights support triage but never reject or commit on our behalf.",
            ].map((line) => (
              <div key={line} className="flex gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 text-[9.5px] leading-4 text-mist-400">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-mint-400" />{line}
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-lg border border-electric-400/15 bg-electric-500/[0.04] p-3 text-[8.5px] leading-4 text-mist-500">Demo client records are seeded. Any lead converted in this workspace persists in this browser only until a server API is connected.</div>
        </Panel>
      </div>

      <Modal open={Boolean(client)} onClose={() => setSelectedClient(null)} title={client?.name ?? "Client"} width="max-w-xl">
        {client && (
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={client.status} /><span className="text-[9.5px] text-mist-500">{client.industry} · {client.country}</span></div>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Annual revenue", value: money(client.arr, client.currency, true) },
                { label: "Health", value: `${client.health}%` },
                { label: "Client since", value: formatDate(client.since) },
                { label: "Projects", value: String(db.projects.filter((project) => project.clientId === client.id).length) },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
                  <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div>
                  <div className="mt-1 text-[12px] font-medium text-mist-100">{item.value}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-white/[0.07] p-3">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Primary contact</div>
              <div className="mt-1.5 text-[11px] text-mist-200">{client.contactName}</div>
              <a href={`mailto:${client.contactEmail}`} className="mt-0.5 block text-[10px] text-electric-300">{client.contactEmail}</a>
            </div>
            <div className="mt-4">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Projects</div>
              <div className="mt-2 space-y-2">
                {db.projects.filter((project) => project.clientId === client.id).map((project) => (
                  <div key={project.id} className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5">
                    <div className="flex items-center gap-2"><Briefcase size={12} className="text-electric-300" /><span className="text-[10px] text-mist-200">{project.name}</span></div>
                    <StatusBadge status={project.status} className="scale-90" />
                  </div>
                ))}
                {db.projects.filter((project) => project.clientId === client.id).length === 0 && <div className="text-[9.5px] text-mist-500">No projects recorded yet.</div>}
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Link to="/admin/projects" className="btn btn-secondary btn-sm flex-1">Open projects</Link>
              <a href={`mailto:${client.contactEmail}`} className="btn btn-primary btn-sm flex-1">Email client</a>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
