import { useMemo, useState } from "react";
import { Lifebuoy, WarningCircle, CheckCircle, Clock } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Modal, Panel, SearchInput, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { can, updateSupportStatus, useCurrentUser, useDb } from "../../lib/store";
import { formatDateTime, relativeTime } from "../../lib/utils";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "in-progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
];

export function SupportPage() {
  const db = useDb();
  const user = useCurrentUser();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const canWrite = can(user?.role, "projects:write");
  const request = db.supportRequests.find((item) => item.id === selected);

  const rows = useMemo(() => {
    const query = search.toLowerCase().trim();
    return db.supportRequests.filter((item) => {
      const client = db.clients.find((candidate) => candidate.id === item.clientId);
            const clientLabel = client?.name ?? "Concierge / unverified";
      return (!query || [item.subject, item.assignee, client?.name ?? ""].join(" ").toLowerCase().includes(query)) && (filter === "all" || item.status === filter);
    });
  }, [db.supportRequests, db.clients, search, filter]);

  return (
    <>
      <AdminPageHeader
        eyebrow="Delivery"
        title="Support requests"
        description="Client support queue with priority, ownership and SLA context. Managed support activity is tracked here."
      />

      {feedback && <div className="mb-3 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">{feedback}</div>}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Open requests" value={String(db.supportRequests.filter((item) => item.status !== "resolved").length)} hint="Awaiting resolution" tone="blue" icon={<Lifebuoy size={13} />} />
        <AdminStat label="Critical / high" value={String(db.supportRequests.filter((item) => ["critical", "high"].includes(item.priority) && item.status !== "resolved").length)} hint="Needs immediate attention" tone="rose" icon={<WarningCircle size={13} />} />
        <AdminStat label="In progress" value={String(db.supportRequests.filter((item) => item.status === "in-progress").length)} hint="Actively owned" tone="amber" icon={<Clock size={13} />} />
        <AdminStat label="Resolved" value={String(db.supportRequests.filter((item) => item.status === "resolved").length)} hint="Closed requests" tone="mint" icon={<CheckCircle size={13} />} />
      </div>

      <Panel className="mt-3" noPadding>
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] p-3.5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search support requests..." className="w-full sm:w-[300px]" />
          <Select value={filter} onChange={setFilter} options={STATUS_OPTIONS} label="Filter support requests" className="w-[130px]" />
          <span className="ml-auto font-mono text-[9px] text-mist-600">{rows.length} results</span>
        </div>
        <div className="divide-y divide-white/[0.045]">
          {rows.map((item) => {
            const client = db.clients.find((candidate) => candidate.id === item.clientId);
            const clientLabel = client?.name ?? "Concierge / unverified";
            return (
              <button key={item.id} type="button" onClick={() => setSelected(item.id)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg border ${item.priority === "critical" ? "border-rose-400/25 bg-rose-400/10 text-rose-400" : item.priority === "high" ? "border-amber-400/25 bg-amber-400/10 text-amber-400" : "border-white/10 bg-white/[0.03] text-mist-400"}`}><Lifebuoy size={14} /></span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10.5px] font-medium text-mist-100">{item.subject}</div>
                  <div className="mt-0.5 text-[8.5px] text-mist-500">{clientLabel} · {item.assignee} · {relativeTime(item.createdAt)}</div>
                </div>
                <StatusBadge status={item.priority} className="scale-[0.85]" />
                <StatusBadge status={item.status} className="scale-[0.85]" />
                <span className="hidden text-[8px] text-mist-600 lg:block">{item.sla}</span>
              </button>
            );
          })}
          {rows.length === 0 && <div className="px-4 py-10 text-center text-[10px] text-mist-500">No support requests match.</div>}
        </div>
      </Panel>

      <Modal open={Boolean(request)} onClose={() => setSelected(null)} title={request?.subject ?? "Support request"} width="max-w-xl">
        {request && (
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={request.priority} /><StatusBadge status={request.status} /><span className="text-[9px] text-mist-600">{formatDateTime(request.createdAt)}</span></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {[
                { label: "Client", value: db.clients.find((client) => client.id === request.clientId)?.name ?? "Concierge / unverified" },
                { label: "Assignee", value: request.assignee },
                { label: "SLA target", value: request.sla },
                { label: "Reference", value: request.id },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3"><div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div><div className="mt-1 text-[10.5px] text-mist-200">{item.value}</div></div>
              ))}
            </div>
            <div className="mt-4 rounded-lg border border-white/[0.07] p-3">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Request detail</div>
              <p className="mt-1.5 text-[10px] leading-5 text-mist-400">The client has reported this issue through the managed support channel. Update the status when action is taken. External notifications require the email or WhatsApp integration to be configured.</p>
            </div>
            {canWrite && (
              <div className="mt-4 flex flex-wrap gap-2">
                {(["open", "in-progress", "resolved"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className={`btn btn-sm ${request.status === status ? "btn-primary" : "btn-secondary"}`}
                    onClick={() => {
                      try { updateSupportStatus(request.id, status); setFeedback(`Support request marked ${status}.`); setSelected(null); }
                      catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update request."); }
                    }}
                  >
                    Mark {status.replace("-", " ")}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
