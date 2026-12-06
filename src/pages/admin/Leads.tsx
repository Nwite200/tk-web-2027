import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, DownloadSimple, Funnel, Plus } from "@phosphor-icons/react";
import { AdminPageHeader, DataTable, Panel, ScoreBadge, SearchInput, Select, Avatar } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { useDb } from "../../lib/store";
import { formatDate, money, toCsv, downloadFile } from "../../lib/utils";
import { leadValue } from "../../lib/metrics";
import { SERVICE_REQUIREMENTS } from "../../lib/scoring";
import type { Lead } from "../../lib/types";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "qualified", label: "Qualified" },
  { value: "proposal", label: "Proposal" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

const CLASS_OPTIONS = [
  { value: "all", label: "All classifications" },
  { value: "Priority opportunity", label: "Priority opportunity" },
  { value: "Qualified opportunity", label: "Qualified opportunity" },
  { value: "Nurture", label: "Nurture" },
  { value: "Early-stage enquiry", label: "Early-stage enquiry" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "score", label: "Highest score" },
  { value: "value", label: "Highest estimated value" },
  { value: "followup", label: "Follow-up date" },
];

export function LeadsPage() {
  const db = useDb();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState("all");
  const [classification, setClassification] = useState("all");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    setSearch(params.get("q") ?? "");
  }, [params]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    let rows = db.leads.filter((lead) => {
      const matchesQuery = !query || [lead.contact.name, lead.contact.company, lead.contact.email, lead.ref, lead.business.industry, ...lead.tags].join(" ").toLowerCase().includes(query);
      const matchesStatus = status === "all" || lead.status === status;
      const matchesClass = classification === "all" || lead.classification === classification;
      return matchesQuery && matchesStatus && matchesClass;
    });
    rows = rows.slice().sort((a, b) => {
      if (sort === "score") return b.score - a.score;
      if (sort === "value") return leadValue(b) - leadValue(a);
      if (sort === "followup") return (a.followUpAt ? new Date(a.followUpAt).getTime() : Infinity) - (b.followUpAt ? new Date(b.followUpAt).getTime() : Infinity);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return rows;
  }, [db.leads, search, status, classification, sort]);

  const exportRows = () => {
    const rows = filtered.map((lead) => ({
      reference: lead.ref,
      name: lead.contact.name,
      company: lead.contact.company,
      email: lead.contact.email,
      phone: lead.contact.phone,
      country: lead.contact.country,
      industry: lead.business.industry,
      services: lead.services.join("; "),
      budget: lead.budget.range,
      currency: lead.budget.currency,
      status: lead.status,
      classification: lead.classification,
      score: lead.score,
      owner: lead.owner,
      followUp: lead.followUpAt ?? "",
      created: lead.createdAt,
    }));
    downloadFile(`tk-leads-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows), "text/csv");
  };

  const activeCount = db.leads.filter((lead) => !["won", "lost"].includes(lead.status)).length;
  const priorityCount = db.leads.filter((lead) => lead.classification === "Priority opportunity" && !["won", "lost"].includes(lead.status)).length;
  const pipeline = db.leads.filter((lead) => !["won", "lost"].includes(lead.status)).reduce((sum, lead) => sum + leadValue(lead), 0);

  return (
    <>
      <AdminPageHeader
        eyebrow="Growth"
        title="Leads"
        description="Enquiries from the public assessment and contact form, combined with seeded demo records. Every assessment is scored and explained."
        actions={
          <>
            <button type="button" onClick={exportRows} className="btn btn-secondary btn-sm"><DownloadSimple size={13} /> Export CSV</button>
            <Link to="/start-project" className="btn btn-primary btn-sm"><Plus size={13} /> New assessment</Link>
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: "All leads", value: db.leads.length },
          { label: "Active", value: activeCount },
          { label: "Priority", value: priorityCount },
          { label: "Estimated pipeline", value: money(pipeline, "NGN", true) },
        ].map((item) => (
          <div key={item.label} className="rounded-lg border border-white/[0.075] bg-white/[0.018] px-3.5 py-3">
            <div className="text-[9px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div>
            <div className="mt-1 text-lg font-semibold tracking-tight text-white">{item.value}</div>
          </div>
        ))}
      </div>

      <Panel noPadding>
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3.5 lg:flex-row lg:items-center">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, company, reference..." className="lg:w-[280px]" />
          <div className="flex flex-wrap items-center gap-2">
            <Funnel size={13} className="text-mist-600" />
            <Select value={status} onChange={setStatus} options={STATUS_OPTIONS} label="Filter by status" className="w-[130px]" />
            <Select value={classification} onChange={setClassification} options={CLASS_OPTIONS} label="Filter by classification" className="w-[165px]" />
            <Select value={sort} onChange={setSort} options={SORT_OPTIONS} label="Sort leads" className="w-[150px]" />
          </div>
          <span className="ml-auto font-mono text-[9px] text-mist-600">{filtered.length} result{filtered.length === 1 ? "" : "s"}</span>
        </div>

        <div className="hidden lg:block">
          <DataTable
            rows={filtered}
            onRowClick={(lead) => navigate(`/admin/leads/${lead.id}`)}
            minWidth={980}
            columns={[
              {
                key: "lead",
                header: "Lead",
                render: (lead: Lead) => (
                  <div className="flex items-center gap-2.5">
                    <Avatar name={lead.contact.name} className="h-7 w-7 text-[8px]" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2"><span className="font-medium text-mist-100">{lead.contact.name}</span>{lead.demo && <span className="rounded bg-white/[0.05] px-1 py-0.5 font-mono text-[7px] uppercase tracking-[0.08em] text-mist-600">Demo</span>}</div>
                      <div className="mt-0.5 text-[9.5px] text-mist-500">{lead.contact.company} · {lead.contact.country}</div>
                    </div>
                  </div>
                ),
              },
              {
                key: "classification",
                header: "Intelligence",
                render: (lead: Lead) => (
                  <div>
                    <div className="flex items-center gap-2"><ScoreBadge score={lead.score} /><span className="text-[9px] text-mist-400">{lead.classification.replace(" opportunity", "")}</span></div>
                    <div className="mt-1 font-mono text-[8px] text-mist-600">{lead.assessment.urgency} · {lead.assessment.technicalComplexity} complexity</div>
                  </div>
                ),
              },
              {
                key: "services",
                header: "Interest",
                render: (lead: Lead) => (
                  <div className="max-w-[150px]">
                    <div className="truncate text-[10px] text-mist-300">{lead.services.map((service) => SERVICE_REQUIREMENTS[service]?.label ?? service).join(", ")}</div>
                    <div className="mt-0.5 text-[8.5px] text-mist-600">{lead.business.industry}</div>
                  </div>
                ),
              },
              {
                key: "budget",
                header: "Budget",
                render: (lead: Lead) => (
                  <div>
                    <div className="text-[10px] text-mist-300">{lead.budget.range === "not-sure" ? "Not established" : `${lead.budget.currency} range`}</div>
                    <div className="mt-0.5 text-[8.5px] text-mist-600">{formatDate(lead.createdAt, { day: "2-digit", month: "short" })}</div>
                  </div>
                ),
              },
              { key: "status", header: "Status", render: (lead: Lead) => <StatusBadge status={lead.status} /> },
              {
                key: "owner",
                header: "Owner",
                render: (lead: Lead) => <span className="text-[10px] text-mist-400">{lead.owner}</span>,
              },
              {
                key: "followUp",
                header: "Follow-up",
                render: (lead: Lead) => {
                  const overdue = lead.followUpAt && new Date(lead.followUpAt).getTime() < Date.now() && !["won", "lost"].includes(lead.status);
                  return <span className={`text-[9.5px] ${overdue ? "text-rose-400" : "text-mist-500"}`}>{lead.followUpAt ? formatDate(lead.followUpAt, { day: "2-digit", month: "short" }) : "Not set"}</span>;
                },
              },
              { key: "open", header: "", render: () => <ArrowUpRight size={13} className="text-mist-600" /> },
            ]}
          />
        </div>

        <div className="divide-y divide-white/[0.05] lg:hidden">
          {filtered.map((lead) => (
            <Link key={lead.id} to={`/admin/leads/${lead.id}`} className="block p-4 transition hover:bg-white/[0.02]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[12px] font-medium text-mist-100">{lead.contact.company}</div>
                  <div className="mt-0.5 text-[10px] text-mist-500">{lead.contact.name} · {lead.contact.country}</div>
                </div>
                <ScoreBadge score={lead.score} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={lead.status} />
                <span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-mist-500">{lead.classification.replace(" opportunity", "")}</span>
                <span className="text-[9px] text-mist-600">{formatDate(lead.createdAt)}</span>
              </div>
              <div className="mt-3 text-[10px] text-mist-500">{lead.services.map((service) => SERVICE_REQUIREMENTS[service]?.label ?? service).join(" · ")}</div>
            </Link>
          ))}
          {filtered.length === 0 && <div className="px-4 py-10 text-center text-[11px] text-mist-500">No leads match the current filters.</div>}
        </div>
      </Panel>

      <div className="mt-3 flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.015] px-3.5 py-2.5">
        <span className="text-[9.5px] text-mist-500">Lead scores are decision support. Human review is required and no prospect is rejected automatically.</span>
        <Link to="/admin/ai-intelligence" className="flex items-center gap-1 text-[9.5px] text-electric-300 hover:text-white">AI intelligence <ArrowRight size={11} /></Link>
      </div>
    </>
  );
}
