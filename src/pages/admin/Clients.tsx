import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Buildings, FolderOpen, Lifebuoy, UsersThree } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Avatar, Modal, Panel, SearchInput } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { useDb } from "../../lib/store";
import { formatDate, money } from "../../lib/utils";
import { toNgn } from "../../lib/metrics";

export function ClientsPage() {
  const db = useDb();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const client = db.clients.find((item) => item.id === selected);

  const filtered = useMemo(() => {
    const query = search.toLowerCase().trim();
    return db.clients.filter((item) => !query || [item.name, item.industry, item.country, item.contactName].join(" ").toLowerCase().includes(query));
  }, [db.clients, search]);

  const recurring = db.clients.reduce((sum, item) => sum + toNgn(item.arr, item.currency), 0);
  const avgHealth = db.clients.length ? Math.round(db.clients.reduce((sum, item) => sum + item.health, 0) / db.clients.length) : 0;

  return (
    <>
      <AdminPageHeader
        eyebrow="Delivery"
        title="Clients"
        description="The client book: revenue, health and delivery context for current and onboarding relationships."
        actions={<Link to="/admin/leads" className="btn btn-secondary btn-sm">Convert a lead <ArrowRight size={13} /></Link>}
      />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Total clients" value={String(db.clients.length)} hint={`${db.clients.filter((c) => c.status === "active").length} active · ${db.clients.filter((c) => c.status === "onboarding").length} onboarding`} tone="blue" icon={<UsersThree size={13} />} />
        <AdminStat label="Recurring revenue" value={money(recurring, "NGN", true)} hint="Annualised, Naira equivalent" tone="mint" icon={<Buildings size={13} />} />
        <AdminStat label="Average health" value={`${avgHealth}%`} hint="Seeded client health indicator" tone="cyan" icon={<Lifebuoy size={13} />} />
        <AdminStat label="Open projects" value={String(db.projects.filter((project) => project.status !== "live").length)} hint="Across all clients" tone="violet" icon={<FolderOpen size={13} />} />
      </div>

      <Panel className="mt-3" noPadding>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] p-3.5">
          <SearchInput value={search} onChange={setSearch} placeholder="Search clients..." className="w-full sm:w-[280px]" />
          <span className="font-mono text-[9px] text-mist-600">{filtered.length} clients</span>
        </div>
        <div className="grid gap-px bg-white/[0.05] sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const projects = db.projects.filter((project) => project.clientId === item.id);
            const support = db.supportRequests.filter((request) => request.clientId === item.id && request.status !== "resolved");
            return (
              <button key={item.id} type="button" onClick={() => setSelected(item.id)} className="bg-[#080726] p-4 text-left transition hover:bg-[#0a092c]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={item.name} className="h-9 w-9 text-[9px]" />
                    <div><div className="text-[11px] font-medium text-mist-100">{item.name}</div><div className="mt-0.5 text-[8.5px] text-mist-500">{item.industry} · {item.country}</div></div>
                  </div>
                  <StatusBadge status={item.status} className="scale-[0.85]" />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div><div className="font-mono text-[7.5px] uppercase tracking-[0.08em] text-mist-600">Revenue</div><div className="mt-1 text-[10.5px] text-mist-200">{money(item.arr, item.currency, true)}</div></div>
                  <div><div className="font-mono text-[7.5px] uppercase tracking-[0.08em] text-mist-600">Projects</div><div className="mt-1 text-[10.5px] text-mist-200">{projects.length}</div></div>
                  <div><div className="font-mono text-[7.5px] uppercase tracking-[0.08em] text-mist-600">Support</div><div className={`mt-1 text-[10.5px] ${support.length ? "text-amber-400" : "text-mist-200"}`}>{support.length} open</div></div>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-[8px] text-mist-600"><span>Client health</span><span>{item.health}%</span></div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.07]"><div className={`h-full rounded-full ${item.health >= 80 ? "bg-mint-400" : item.health >= 65 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${item.health}%` }} /></div>
                </div>
              </button>
            );
          })}
        </div>
      </Panel>

      <Modal open={Boolean(client)} onClose={() => setSelected(null)} title={client?.name ?? "Client"} width="max-w-2xl">
        {client && (
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={client.status} /><span className="text-[9.5px] text-mist-500">{client.industry} · {client.country} · client since {formatDate(client.since)}</span></div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: "Annual revenue", value: money(client.arr, client.currency) },
                { label: "Health", value: `${client.health}%` },
                { label: "Active projects", value: String(db.projects.filter((p) => p.clientId === client.id && p.status !== "live").length) },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3"><div className="font-mono text-[7.5px] uppercase tracking-[0.08em] text-mist-600">{item.label}</div><div className="mt-1 text-[12px] font-medium text-mist-100">{item.value}</div></div>
              ))}
            </div>
            <div className="mt-3 rounded-lg border border-white/[0.07] p-3">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Primary contact</div>
              <div className="mt-1.5 text-[11px] text-mist-200">{client.contactName}</div>
              <a href={`mailto:${client.contactEmail}`} className="text-[10px] text-electric-300">{client.contactEmail}</a>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div>
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Projects</div>
                <div className="mt-2 space-y-1.5">
                  {db.projects.filter((project) => project.clientId === client.id).map((project) => (
                    <div key={project.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] px-2.5 py-2"><span className="truncate text-[9.5px] text-mist-300">{project.name}</span><StatusBadge status={project.status} className="scale-[0.8]" /></div>
                  ))}
                </div>
              </div>
              <div>
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Open support</div>
                <div className="mt-2 space-y-1.5">
                  {db.supportRequests.filter((request) => request.clientId === client.id).map((request) => (
                    <div key={request.id} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] px-2.5 py-2"><span className="truncate text-[9.5px] text-mist-300">{request.subject}</span><StatusBadge status={request.status} className="scale-[0.8]" /></div>
                  ))}
                </div>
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
