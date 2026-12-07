import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChatCircleDots,
  CheckCircle,
  Clock,
  GearSix,
  Headset,
  PencilSimple,
  Plus,
  ShieldCheck,
  Sparkle,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  AdminPageHeader,
  AdminStat,
  AdminTabs,
  Avatar,
  DataTable,
  Modal,
  Panel,
  SearchInput,
  Select,
  Toggle,
} from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { AreaChart, HBarList } from "../../components/admin/AdminCharts";
import { useDb, useCurrentUser, can } from "../../lib/store";
import {
  markConciergeConversationReviewed,
  redactConciergeConversation,
  saveKnowledgeEntry,
  setConciergeConversationStatus,
  setKnowledgeActive,
  updateConciergeConfig,
  updateConciergeHandover,
} from "../../lib/store";
import { teamAvailability } from "../../lib/concierge/engine";
import { getConciergeMetrics } from "../../lib/concierge/metrics";
import type {
  ConciergeConfig,
  ConciergeConversation,
  ConciergeHandover,
  HandoverDepartment,
  KnowledgeEntry,
  KnowledgeType,
} from "../../lib/types";
import { formatDate, formatDateTime, relativeTime } from "../../lib/utils";
import { cn } from "../../lib/utils";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "conversations", label: "Conversations" },
  { key: "handovers", label: "Handovers" },
  { key: "knowledge", label: "Knowledge base" },
  { key: "configuration", label: "Configuration" },
  { key: "analytics", label: "Usage & quality" },
];

const KNOWLEDGE_TYPES: KnowledgeType[] = ["company", "service", "industry", "pricing", "faq", "case-study", "policy", "document"];
const DAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

const emptyKnowledge = {
  id: undefined as string | undefined,
  type: "faq" as KnowledgeType,
  title: "",
  summary: "",
  content: "",
  keywords: "",
  url: "",
  serviceKey: "",
  industrySlug: "",
  active: true,
};

export function ConciergeAdminPage() {
  const db = useDb();
  const user = useCurrentUser();
  const canManage = can(user?.role, "concierge:manage");
  const canWrite = can(user?.role, "leads:write");
  const [params, setParams] = useSearchParams();
  const [tab, setTabState] = useState(params.get("tab") ?? "overview");
  const [feedback, setFeedback] = useState("");
  const [conversationFilter, setConversationFilter] = useState("all");
  const [conversationSearch, setConversationSearch] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [handoverFilter, setHandoverFilter] = useState("all");
  const [knowledgeSearch, setKnowledgeSearch] = useState("");
  const [knowledgeType, setKnowledgeType] = useState("all");
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(params.get("conversation"));
  const [selectedHandoverId, setSelectedHandoverId] = useState<string | null>(null);
  const [knowledgeEditor, setKnowledgeEditor] = useState<typeof emptyKnowledge | null>(null);
  const [config, setConfig] = useState<ConciergeConfig>(db.concierge);

  useEffect(() => {
    setConfig(db.concierge);
  }, [db.concierge]);

  useEffect(() => {
    const requestedTab = params.get("tab");
    const requestedConversation = params.get("conversation");
    if (requestedTab && requestedTab !== tab) setTabState(requestedTab);
    if (requestedConversation) {
      setSelectedConversationId(requestedConversation);
      setTabState("conversations");
    }
  }, [params]);

  const metrics = useMemo(() => getConciergeMetrics(db.conversations, db.handovers, 30), [db.conversations, db.handovers]);
  const conversation = db.conversations.find((item) => item.id === selectedConversationId);
  const handover = db.handovers.find((item) => item.id === selectedHandoverId);
  const linkedLead = conversation?.leadId ? db.leads.find((lead) => lead.id === conversation.leadId) : undefined;
  const linkedHandover = conversation?.handoverId ? db.handovers.find((item) => item.id === conversation.handoverId) : undefined;
  const linkedSupport = conversation?.supportRequestId ? db.supportRequests.find((item) => item.id === conversation.supportRequestId) : undefined;
  const availability = teamAvailability(db.concierge);

  const setTab = (key: string) => {
    setTabState(key);
    const next = new URLSearchParams(params);
    next.set("tab", key);
    next.delete("conversation");
    setParams(next, { replace: true });
    setSelectedConversationId(null);
  };

  const conversations = useMemo(() => {
    const query = conversationSearch.toLowerCase().trim();
    return db.conversations
      .filter((item) => conversationFilter === "all" || item.status === conversationFilter)
      .filter((item) => !flaggedOnly || item.unanswered || item.feedback === "not-helpful" || !item.reviewed)
      .filter((item) => {
        if (!query) return true;
        const lead = item.leadId ? db.leads.find((record) => record.id === item.leadId) : undefined;
        return [item.visitorRef, item.page, item.summary ?? "", item.facts.company ?? "", lead?.contact.company ?? "", item.messages.map((message) => message.content).join(" ")].join(" ").toLowerCase().includes(query);
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [db.conversations, db.leads, conversationFilter, conversationSearch, flaggedOnly]);

  const handovers = useMemo(
    () =>
      db.handovers
        .filter((item) => handoverFilter === "all" || item.status === handoverFilter)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [db.handovers, handoverFilter],
  );

  const knowledge = useMemo(() => {
    const query = knowledgeSearch.toLowerCase().trim();
    return db.knowledge
      .filter((entry) => knowledgeType === "all" || entry.type === knowledgeType)
      .filter((entry) => !query || [entry.title, entry.summary, entry.content, entry.keywords.join(" ")].join(" ").toLowerCase().includes(query))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [db.knowledge, knowledgeSearch, knowledgeType]);

  const act = (fn: () => void, message: string) => {
    try {
      fn();
      setFeedback(message);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Action failed.");
    }
  };

  const openConversation = (id: string) => {
    setSelectedConversationId(id);
    const next = new URLSearchParams(params);
    next.set("tab", "conversations");
    next.set("conversation", id);
    setParams(next, { replace: true });
    setTabState("conversations");
  };

  const changeHandover = (id: string, status: ConciergeHandover["status"], assignedTo?: string) => {
    act(() => updateConciergeHandover(id, status, assignedTo), `Handover marked ${status.replace("-", " ")}.`);
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Growth"
        title="TK AI Concierge"
        description="The website sales and service assistant: conversations, qualified leads, human handovers, approved knowledge and configuration."
        actions={
          <>
            <Link to="/" className="btn btn-secondary btn-sm">View website <ArrowUpRight size={12} /></Link>
            <Link to="/admin/leads" className="btn btn-primary btn-sm">Open leads <ArrowRight size={13} /></Link>
          </>
        }
      />

      {feedback && (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">
          <CheckCircle size={13} className="mt-0.5 shrink-0 text-electric-300" /><span className="flex-1">{feedback}</span>
          <button type="button" onClick={() => setFeedback("")} className="text-[8px] uppercase tracking-[0.1em] text-mist-600">Dismiss</button>
        </div>
      )}

      <Panel noPadding>
        <div className="min-w-0 px-3 pt-2">
          <AdminTabs tabs={TABS.map((item) => ({ ...item, count: item.key === "handovers" ? metrics.pendingHandovers : item.key === "conversations" ? metrics.conversations : undefined }))} active={tab} onChange={setTab} />
        </div>

        <div className="p-4">
          {tab === "overview" && (
            <div>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
                <AdminStat label="Conversations" value={String(metrics.conversations)} hint="Last 30 days" tone="blue" icon={<ChatCircleDots size={13} />} />
                <AdminStat label="Live now" value={String(db.conversations.filter((item) => item.status !== "closed" && Date.now() - new Date(item.updatedAt).getTime() < 15 * 60_000).length)} hint="Active in the last 15 minutes" tone="mint" icon={<Sparkle size={13} />} />
                <AdminStat label="Leads captured" value={String(metrics.leadsCaptured)} hint={`${metrics.leadConversion}% of conversations`} tone="violet" icon={<Headset size={13} />} />
                <AdminStat label="Pending handovers" value={String(metrics.pendingHandovers)} hint="Awaiting a human" tone="amber" icon={<WarningCircle size={13} />} />
                <AdminStat label="Unanswered" value={String(metrics.unanswered)} hint="Flagged for review" tone="rose" icon={<GearSix size={13} />} />
                <AdminStat label="Helpful feedback" value={`${metrics.helpful + metrics.notHelpful === 0 ? 0 : Math.round((metrics.helpful / (metrics.helpful + metrics.notHelpful)) * 100)}%`} hint={`${metrics.helpful} helpful · ${metrics.notHelpful} not`} tone="cyan" icon={<CheckCircle size={13} />} />
              </div>

              <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
                <Panel title="Recent conversations" description="The latest website conversations and their outcome" action={<button type="button" onClick={() => setTab("conversations")} className="text-[9px] text-electric-300">All conversations</button>} noPadding>
                  <div className="divide-y divide-white/[0.045]">
                    {db.conversations.slice(0, 5).map((item) => {
                      const lead = item.leadId ? db.leads.find((record) => record.id === item.leadId) : undefined;
                      return (
                        <button key={item.id} type="button" onClick={() => openConversation(item.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/[0.02]">
                          <Avatar name={lead?.contact.company || item.visitorRef} className="h-8 w-8 text-[8px]" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2"><span className="truncate text-[10.5px] font-medium text-mist-100">{lead?.contact.company || item.facts.company || item.visitorRef}</span>{item.demo && <span className="rounded bg-white/[0.05] px-1 py-0.5 font-mono text-[6.5px] uppercase tracking-[0.08em] text-mist-600">Demo</span>}</div>
                            <div className="mt-0.5 truncate text-[8.5px] text-mist-500">{item.page} · {item.messages.length} messages · {relativeTime(item.updatedAt)}</div>
                          </div>
                          <StatusBadge status={item.status} className="scale-[0.85]" />
                          {item.unanswered && <WarningCircle size={13} className="text-amber-400" />}
                        </button>
                      );
                    })}
                  </div>
                </Panel>

                <Panel title="Pending human handovers" description="Requests that need a person" action={<button type="button" onClick={() => setTab("handovers")} className="text-[9px] text-electric-300">All handovers</button>} noPadding>
                  <div className="divide-y divide-white/[0.045]">
                    {db.handovers.filter((item) => item.status === "pending").slice(0, 4).map((item) => (
                      <button key={item.id} type="button" onClick={() => { setSelectedHandoverId(item.id); }} className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition hover:bg-white/[0.02]">
                        <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${item.urgency === "urgent" ? "bg-rose-400" : "bg-amber-400"}`} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] font-medium text-mist-100">{item.name} · {item.department}</div>
                          <div className="mt-0.5 line-clamp-2 text-[8.5px] leading-4 text-mist-500">{item.reason}</div>
                        </div>
                        <span className="shrink-0 text-[8px] text-mist-600">{relativeTime(item.createdAt)}</span>
                      </button>
                    ))}
                    {db.handovers.filter((item) => item.status === "pending").length === 0 && <div className="px-4 py-8 text-center text-[10px] text-mist-500">No pending handovers.</div>}
                  </div>
                </Panel>
              </div>

              <div className="mt-3 grid gap-3 md:grid-cols-3">
                <Panel title="Agent status" description="Public widget configuration">
                  <div className="flex items-start gap-3">
                    <img src="/images/concierge-avatar.jpg" alt="TK AI Concierge synthetic persona" className="h-12 w-12 rounded-full border border-white/15 object-cover" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2"><span className="text-[10.5px] font-medium text-mist-100">TK AI Concierge</span><StatusBadge status={db.concierge.enabled ? "active" : "suspended"} /></div>
                      <div className="mt-1 font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Synthetic AI persona</div>
                    </div>
                  </div>
                  <div className="mt-2 text-[9px] leading-4 text-mist-500">Grounding: approved knowledge base. Provider narrative is not configured; no external AI call is made in this environment.</div>
                  <button type="button" onClick={() => setTab("configuration")} className="mt-3 text-[9px] text-electric-300">Open configuration</button>
                </Panel>
                <Panel title="Knowledge health" description="Admin-managed retrieval sources">
                  <div className="flex items-end justify-between"><div className="text-2xl font-semibold text-white">{db.knowledge.filter((entry) => entry.active).length}</div><span className="text-[9px] text-mist-500">of {db.knowledge.length} active</span></div>
                  <div className="mt-1 text-[9px] text-mist-500">Last update {relativeTime(db.knowledge.slice().sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0]?.updatedAt ?? new Date())}</div>
                  <button type="button" onClick={() => setTab("knowledge")} className="mt-3 text-[9px] text-electric-300">Manage knowledge</button>
                </Panel>
                <Panel title="Team availability" description="Configured business hours">
                  <div className="flex items-center gap-2 text-[10px] text-mist-300"><span className={cn("h-1.5 w-1.5 rounded-full", availability.online ? "bg-mint-400" : "bg-amber-400")} />{availability.online ? "Team online" : "Team offline"}</div>
                  <p className="mt-2 text-[9px] leading-4 text-mist-500">{availability.label}</p>
                  <button type="button" onClick={() => setTab("configuration")} className="mt-3 text-[9px] text-electric-300">Edit hours</button>
                </Panel>
              </div>
            </div>
          )}

          {tab === "conversations" && (
            <div>
              <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center">
                <SearchInput value={conversationSearch} onChange={setConversationSearch} placeholder="Search conversations, page, company..." className="md:w-[300px]" />
                <Select value={conversationFilter} onChange={setConversationFilter} options={[{ value: "all", label: "All statuses" }, { value: "active", label: "Active" }, { value: "lead-captured", label: "Lead captured" }, { value: "handover", label: "Handover" }, { value: "support", label: "Support" }, { value: "closed", label: "Closed" }]} label="Filter conversations" className="w-[145px]" />
                <Toggle checked={flaggedOnly} onChange={setFlaggedOnly} label="Show only flagged or unreviewed conversations" />
                <span className="text-[9px] text-mist-500">Flagged / unreviewed</span>
                <span className="ml-auto font-mono text-[9px] text-mist-600">{conversations.length} results</span>
              </div>
              <Panel noPadding>
                <DataTable
                  rows={conversations}
                  onRowClick={(row) => openConversation(row.id)}
                  minWidth={980}
                  empty="No conversations match the current filters."
                  columns={[
                    {
                      key: "visitor",
                      header: "Visitor",
                      render: (row: ConciergeConversation) => {
                        const lead = row.leadId ? db.leads.find((record) => record.id === row.leadId) : undefined;
                        return <div className="flex items-center gap-2.5"><Avatar name={lead?.contact.company || row.visitorRef} className="h-7 w-7 text-[8px]" /><div><div className="text-[10px] font-medium text-mist-100">{lead?.contact.company || row.facts.company || row.visitorRef}</div><div className="mt-0.5 font-mono text-[8px] text-mist-600">{row.visitorRef} · {row.messages.length} messages</div></div></div>;
                      },
                    },
                    { key: "page", header: "Page", render: (row) => <span className="text-[9px] text-mist-400">{row.page}</span> },
                    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
                    { key: "lead", header: "Lead", render: (row) => row.leadId ? <span className="text-[9px] text-mint-400">Captured</span> : <span className="text-[9px] text-mist-600">Not captured</span> },
                    { key: "feedback", header: "Feedback", render: (row) => row.feedback === "helpful" ? <span className="text-[9px] text-mint-400">Helpful</span> : row.feedback === "not-helpful" ? <span className="text-[9px] text-rose-400">Not helpful</span> : row.unanswered ? <span className="text-[9px] text-amber-400">Needs review</span> : <span className="text-[9px] text-mist-600">—</span> },
                    { key: "reviewed", header: "Reviewed", render: (row) => row.reviewed ? <CheckCircle size={12} className="text-mint-400" /> : <span className="text-[8px] text-mist-600">Pending</span> },
                    { key: "updated", header: "Last activity", render: (row) => <span className="text-[9px] text-mist-500">{relativeTime(row.updatedAt)}</span> },
                  ]}
                />
              </Panel>
            </div>
          )}

          {tab === "handovers" && (
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Select value={handoverFilter} onChange={setHandoverFilter} options={[{ value: "all", label: "All handovers" }, { value: "pending", label: "Pending" }, { value: "in-progress", label: "In progress" }, { value: "resolved", label: "Resolved" }]} label="Filter handovers" className="w-[140px]" />
                <span className="ml-auto font-mono text-[9px] text-mist-600">{handovers.length} handovers</span>
              </div>
              <Panel noPadding>
                <DataTable
                  rows={handovers}
                  onRowClick={(row) => setSelectedHandoverId(row.id)}
                  minWidth={940}
                  empty="No handovers match the current filter."
                  columns={[
                    { key: "name", header: "Contact", render: (row: ConciergeHandover) => <div><div className="text-[10px] font-medium text-mist-100">{row.name}</div><div className="mt-0.5 text-[8px] text-mist-500">{row.email}{row.phone ? ` · ${row.phone}` : ""}</div></div> },
                    { key: "dept", header: "Department", render: (row) => <span className="capitalize text-[9px] text-mist-400">{row.department}</span> },
                    { key: "reason", header: "Reason", render: (row) => <span className="line-clamp-1 max-w-[260px] text-[9px] text-mist-500">{row.reason}</span> },
                    { key: "urgency", header: "Urgency", render: (row) => <StatusBadge status={row.urgency} /> },
                    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
                    { key: "assigned", header: "Assigned", render: (row) => <span className="text-[9px] text-mist-400">{row.assignedTo ?? "Unassigned"}</span> },
                    { key: "created", header: "Created", render: (row) => <span className="text-[8.5px] text-mist-600">{relativeTime(row.createdAt)}</span> },
                  ]}
                />
              </Panel>
            </div>
          )}

          {tab === "knowledge" && (
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <SearchInput value={knowledgeSearch} onChange={setKnowledgeSearch} placeholder="Search approved knowledge..." className="w-full sm:w-[300px]" />
                <Select value={knowledgeType} onChange={setKnowledgeType} options={[{ value: "all", label: "All types" }, ...KNOWLEDGE_TYPES.map((type) => ({ value: type, label: type.replace("-", " ") }))]} label="Filter knowledge type" className="w-[140px]" />
                <span className="ml-auto text-[9px] text-mist-600">{db.knowledge.filter((entry) => entry.active).length} active · {db.knowledge.length} total</span>
                {canManage && <button type="button" onClick={() => setKnowledgeEditor({ ...emptyKnowledge })} className="btn btn-primary btn-sm"><Plus size={12} /> New entry</button>}
              </div>

              <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
                {KNOWLEDGE_TYPES.slice(0, 4).map((type) => (
                  <div key={type} className="rounded-lg border border-white/[0.07] bg-white/[0.018] p-3"><div className="text-[8.5px] uppercase tracking-[0.1em] text-mist-600">{type.replace("-", " ")}</div><div className="mt-1 text-lg font-semibold text-white">{db.knowledge.filter((entry) => entry.type === type).length}</div></div>
                ))}
              </div>

              <Panel noPadding>
                <DataTable
                  rows={knowledge}
                  minWidth={900}
                  empty="No knowledge entries match."
                  columns={[
                    { key: "title", header: "Knowledge entry", render: (entry: KnowledgeEntry) => <div><div className="text-[10px] font-medium text-mist-100">{entry.title}</div><div className="mt-0.5 line-clamp-1 max-w-[340px] text-[8.5px] text-mist-500">{entry.summary}</div></div> },
                    { key: "type", header: "Type", render: (entry) => <span className="capitalize text-[9px] text-mist-400">{entry.type.replace("-", " ")}</span> },
                    { key: "version", header: "Version", render: (entry) => <span className="font-mono text-[9px] text-mist-500">v{entry.version}</span> },
                    { key: "updated", header: "Updated", render: (entry) => <span className="text-[8.5px] text-mist-500">{formatDate(entry.updatedAt)}<br /><span className="text-mist-600">{entry.updatedBy}</span></span> },
                    { key: "active", header: "Published", render: (entry) => <Toggle checked={entry.active} disabled={!canManage} onChange={(value) => act(() => setKnowledgeActive(entry.id, value), `${entry.title} ${value ? "published" : "disabled"}.`)} label={`Publish ${entry.title}`} /> },
                    { key: "edit", header: "", render: (entry) => canManage ? <button type="button" aria-label={`Edit ${entry.title}`} onClick={() => setKnowledgeEditor({ id: entry.id, type: entry.type, title: entry.title, summary: entry.summary, content: entry.content, keywords: entry.keywords.join(", "), url: entry.url ?? "", serviceKey: entry.serviceKey ?? "", industrySlug: entry.industrySlug ?? "", active: entry.active })} className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 text-mist-400 hover:text-white"><PencilSimple size={12} /></button> : <span className="text-[8px] text-mist-600">View</span> },
                  ]}
                />
              </Panel>
            </div>
          )}

          {tab === "configuration" && (
            <div className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
              <div className="space-y-3">
                <Panel title="Agent behaviour" description="All changes are audited and take effect immediately on the public website.">
                  <div className="space-y-3">
                    <ConfigToggle label="Enable TK AI Concierge" description="Show the launcher and auto-greeting on the public website." checked={config.enabled} onChange={(value) => setConfig({ ...config, enabled: value })} disabled={!canManage} />
                    <ConfigToggle label="Lead capture" description="Allow visitors to submit contact details and create a lead." checked={config.leadCaptureEnabled} onChange={(value) => setConfig({ ...config, leadCaptureEnabled: value })} disabled={!canManage} />
                    <ConfigToggle label="Human handover" description="Allow visitors to request a callback or human follow-up." checked={config.handoverEnabled} onChange={(value) => setConfig({ ...config, handoverEnabled: value })} disabled={!canManage} />
                    <ConfigToggle label="Existing-client support" description="Allow support request capture without exposing private records." checked={config.supportEnabled} onChange={(value) => setConfig({ ...config, supportEnabled: value })} disabled={!canManage} />
                    <ConfigToggle label="Consultation requests" description="Record preferred meeting times for the team to confirm." checked={config.schedulingEnabled} onChange={(value) => setConfig({ ...config, schedulingEnabled: value })} disabled={!canManage} />
                    <ConfigToggle label="Show knowledge sources" description="Display the approved source links beneath answers." checked={config.showSources} onChange={(value) => setConfig({ ...config, showSources: value })} disabled={!canManage} />
                    <div>
                      <label htmlFor="escalation-triggers" className="field-label">Additional escalation triggers</label>
                      <input id="escalation-triggers" className="input" value={config.escalationTriggers.join(", ")} onChange={(event) => setConfig({ ...config, escalationTriggers: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) })} disabled={!canManage} placeholder="complaint, legal threat, urgent outage" />
                      <p className="field-hint">Comma-separated phrases that force a human-handover offer. Complaints, billing disputes, existing-client support and explicit human requests are also handled by the core rules.</p>
                    </div>
                  </div>
                </Panel>

                <Panel title="Welcome experience" description="The greeting waits, stays unobtrusive and is dismissed per browser session.">
                  <div className="space-y-3">
                    <div><label htmlFor="concierge-greeting" className="field-label">Welcome message</label><textarea id="concierge-greeting" rows={4} className="textarea text-[11px]" value={config.greeting} onChange={(event) => setConfig({ ...config, greeting: event.target.value })} disabled={!canManage} /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label htmlFor="greeting-delay" className="field-label">Greeting delay (seconds)</label><input id="greeting-delay" type="number" min={0} max={30} className="input" value={config.greetingDelaySeconds} onChange={(event) => setConfig({ ...config, greetingDelaySeconds: Number(event.target.value) })} disabled={!canManage} /></div>
                      <div><label htmlFor="max-messages" className="field-label">Max messages per chat</label><input id="max-messages" type="number" min={10} max={300} className="input" value={config.maxMessagesPerConversation} onChange={(event) => setConfig({ ...config, maxMessagesPerConversation: Number(event.target.value) })} disabled={!canManage} /></div>
                    </div>
                  </div>
                </Panel>

                <Panel title="Business hours and retention">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label htmlFor="business-start" className="field-label">Start</label><input id="business-start" type="time" className="input [color-scheme:dark]" value={config.businessStart} onChange={(event) => setConfig({ ...config, businessStart: event.target.value })} disabled={!canManage} /></div>
                    <div><label htmlFor="business-end" className="field-label">End</label><input id="business-end" type="time" className="input [color-scheme:dark]" value={config.businessEnd} onChange={(event) => setConfig({ ...config, businessEnd: event.target.value })} disabled={!canManage} /></div>
                  </div>
                  <div className="mt-3"><label htmlFor="timezone" className="field-label">Timezone</label><input id="timezone" className="input" value={config.timezone} onChange={(event) => setConfig({ ...config, timezone: event.target.value })} disabled={!canManage} /><p className="field-hint">IANA timezone, for example Africa/Lagos or Europe/London.</p></div>
                  <div className="mt-3"><div className="field-label">Business days</div><div className="flex flex-wrap gap-1.5">{DAYS.map((day) => <button key={day.value} type="button" disabled={!canManage} onClick={() => setConfig({ ...config, businessDays: config.businessDays.includes(day.value) ? config.businessDays.filter((value) => value !== day.value) : [...config.businessDays, day.value] })} className={cn("rounded-full border px-2.5 py-1 text-[9px]", config.businessDays.includes(day.value) ? "border-electric-400/30 bg-electric-500/10 text-electric-300" : "border-white/10 text-mist-500")}>{day.label}</button>)}</div></div>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div><label htmlFor="concierge-retention" className="field-label">Transcript retention (days)</label><input id="concierge-retention" type="number" min={30} max={730} className="input" value={config.retentionDays} onChange={(event) => setConfig({ ...config, retentionDays: Number(event.target.value) })} disabled={!canManage} /></div>
                    <div className="flex items-end"><div className="w-full rounded-lg border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-[9px] text-mist-500">Current: {availability.online ? "team online" : "team offline"}<br />{config.businessStart}–{config.businessEnd} {config.timezone}</div></div>
                  </div>
                </Panel>

                {canManage && <button type="button" className="btn btn-primary" onClick={() => act(() => updateConciergeConfig(config), "AI Concierge configuration saved and audited.")}>Save configuration</button>}
              </div>

              <div className="space-y-3">
                <Panel title="Provider and grounding" description="What is actually connected">
                  <div className="flex items-center gap-2"><StatusBadge status={db.concierge.providerConfigured ? "active" : "pending"} /><span className="text-[10px] text-mist-300">{db.concierge.providerConfigured ? "Provider narrative configured" : "Grounded local engine active"}</span></div>
                  <p className="mt-2 text-[9px] leading-4 text-mist-500">The Concierge answers from the active knowledge base using a deterministic retrieval engine. External AI provider keys are server-side only. No successful provider connection is simulated in this environment.</p>
                  <div className="mt-3 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 text-[8.5px] leading-4 text-mist-500">To enable provider narrative, configure AI_PROVIDER_API_KEY, AI_PROVIDER_BASE_URL and AI_MODEL on the Worker, then set the provider status through a reviewed server deployment. Do not paste keys into the admin UI.</div>
                </Panel>

                <Panel title="Calendar and meetings" description="Booking honesty">
                  <div className="flex items-center gap-2"><StatusBadge status={db.concierge.calendarConfigured ? "active" : "pending"} /><span className="text-[10px] text-mist-300">{db.concierge.calendarConfigured ? "Calendar integration configured" : "No calendar integration"}</span></div>
                  <p className="mt-2 text-[9px] leading-4 text-mist-500">{db.concierge.calendarConfigured ? "The configured scheduling service must confirm a booking before any confirmation is shown." : "The Concierge records a preferred time as a request and creates a follow-up task. It does not claim a meeting is booked."}</p>
                </Panel>

                <Panel title="Guardrails" description="Applied to every conversation">
                  <ul className="space-y-2">
                    {[
                      "Answers use only active, approved knowledge entries.",
                      "No invented services, prices, testimonials, partnerships or client facts.",
                      "No private project data or client records are exposed without human verification.",
                      "Lead scores assist triage; nobody is rejected or discouraged automatically.",
                      "External messages and commercial commitments require human approval.",
                      "Conversations and changes are retained according to the configured policy.",
                    ].map((line) => <li key={line} className="flex gap-2 text-[9px] leading-4 text-mist-400"><ShieldCheck size={11} className="mt-0.5 shrink-0 text-mint-400" />{line}</li>)}
                  </ul>
                </Panel>
              </div>
            </div>
          )}

          {tab === "analytics" && (
            <div>
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
                <AdminStat label="Conversations" value={String(metrics.conversations)} hint="Last 30 days" tone="blue" icon={<ChatCircleDots size={13} />} />
                <AdminStat label="Messages" value={String(metrics.messages)} hint={`${metrics.avgMessages} per conversation`} tone="violet" icon={<ChatCircleDots size={13} />} />
                <AdminStat label="Lead conversion" value={`${metrics.leadConversion}%`} hint={`${metrics.leadsCaptured} leads captured`} tone="mint" icon={<CheckCircle size={13} />} />
                <AdminStat label="Human handovers" value={String(metrics.handovers)} hint={`${metrics.pendingHandovers} pending`} tone="amber" icon={<Headset size={13} />} />
                <AdminStat label="Unanswered" value={String(metrics.unanswered)} hint="Flagged for knowledge improvement" tone="rose" icon={<WarningCircle size={13} />} />
                <AdminStat label="Reviewed" value={String(metrics.reviewed)} hint="Quality-reviewed conversations" tone="cyan" icon={<CheckCircle size={13} />} />
              </div>

              <div className="mt-3 grid gap-3 xl:grid-cols-[1.5fr_1fr]">
                <Panel title="Conversation volume" description="Messages per day from the public Concierge">
                  <AreaChart values={metrics.daily.map((day) => day.messages)} labels={metrics.daily.filter((_, index) => index % 5 === 0).map((day) => new Date(day.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }))} height={170} />
                </Panel>
                <Panel title="Detected intents" description="Topics visitors are asking about">
                  <HBarList items={metrics.intents.map((intent) => ({ label: intent.intent.replace(/-/g, " "), value: intent.count, color: "bg-electric-500" }))} format={(value) => `${value}`} />
                </Panel>
              </div>

              <div className="mt-3 grid gap-3 xl:grid-cols-[1fr_1fr]">
                <Panel title="Usage and cost" description="Honest accounting for this environment">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px]"><span className="text-mist-500">Grounded local engine</span><span className="font-mono text-mist-200">{metrics.localConversations} conversations</span></div>
                    <div className="flex justify-between text-[10px]"><span className="text-mist-500">External provider</span><span className="font-mono text-mist-200">{metrics.providerConversations} conversations</span></div>
                    <div className="flex justify-between text-[10px]"><span className="text-mist-500">Provider cost recorded</span><span className="font-mono text-mist-200">Not configured</span></div>
                    <div className="flex justify-between text-[10px]"><span className="text-mist-500">Monthly message limit</span><span className="font-mono text-mist-200">{db.concierge.maxMessagesPerConversation} / conversation</span></div>
                  </div>
                  <p className="mt-3 border-t border-white/[0.06] pt-3 text-[8.5px] leading-4 text-mist-500">No token cost or provider connection is fabricated. When a server provider is configured, usage and cost should be recorded from provider receipts.</p>
                </Panel>

                <Panel title="Quality review" description="Feedback and conversations needing attention" action={<span className="text-[8.5px] text-mist-600">{metrics.helpful}/{metrics.helpful + metrics.notHelpful} helpful</span>}>
                  <div className="space-y-2">
                    {db.conversations.filter((item) => item.unanswered || item.feedback === "not-helpful" || !item.reviewed).slice(0, 5).map((item) => {
                      const lead = item.leadId ? db.leads.find((record) => record.id === item.leadId) : undefined;
                      return (
                        <button key={item.id} type="button" onClick={() => openConversation(item.id)} className="flex w-full items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 text-left transition hover:bg-white/[0.03]">
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${item.unanswered ? "bg-amber-400" : item.feedback === "not-helpful" ? "bg-rose-400" : "bg-electric-400"}`} />
                          <div className="min-w-0 flex-1"><div className="truncate text-[9.5px] text-mist-200">{lead?.contact.company || item.facts.company || item.visitorRef}</div><div className="mt-0.5 truncate text-[8px] text-mist-500">{item.unanswered ? "Unanswered information" : item.feedback === "not-helpful" ? "Negative feedback" : "Not yet reviewed"} · {relativeTime(item.updatedAt)}</div></div>
                          <ArrowRight size={11} className="shrink-0 text-mist-600" />
                        </button>
                      );
                    })}
                    {db.conversations.filter((item) => item.unanswered || item.feedback === "not-helpful" || !item.reviewed).length === 0 && <div className="py-6 text-center text-[10px] text-mist-500">No conversations need review.</div>}
                  </div>
                </Panel>
              </div>
            </div>
          )}
        </div>
      </Panel>

      {/* Conversation transcript */}
      <Modal open={Boolean(conversation)} onClose={() => setSelectedConversationId(null)} title="Conversation transcript" width="max-w-3xl">
        {conversation && (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={conversation.status} />
              <span className="font-mono text-[8.5px] text-mist-600">{conversation.visitorRef} · {formatDateTime(conversation.startedAt)}</span>
              <span className="text-[8.5px] text-mist-600">Page: {conversation.page}</span>
              {conversation.demo && <span className="rounded bg-white/[0.05] px-1 py-0.5 font-mono text-[7px] uppercase text-mist-600">Demo</span>}
              {conversation.unanswered && <span className="flex items-center gap-1 text-[8.5px] text-amber-400"><WarningCircle size={10} /> Flagged</span>}
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5"><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Lead</div><div className="mt-1 text-[9.5px] text-mist-200">{linkedLead ? <Link to={`/admin/leads/${linkedLead.id}`} className="text-electric-300">{linkedLead.contact.company} · {linkedLead.score}/100</Link> : "Not captured"}</div></div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5"><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Handover</div><div className="mt-1 text-[9.5px] text-mist-200">{linkedHandover ? `${linkedHandover.department} · ${linkedHandover.status}` : "None"}</div></div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5"><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Support</div><div className="mt-1 text-[9.5px] text-mist-200">{linkedSupport ? linkedSupport.subject : "None"}</div></div>
            </div>

            <div className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
              <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">AI summary and qualification</div>
              <p className="mt-1.5 text-[10px] leading-5 text-mist-300">{conversation.summary || "No summary stored."}</p>
              {conversation.score !== undefined && <div className="mt-2 flex items-center gap-2 text-[9px] text-mist-500"><span>Score {conversation.score}/100</span><span>·</span><span>{conversation.classification}</span></div>}
              {conversation.facts.challenge && <p className="mt-2 border-t border-white/[0.06] pt-2 text-[9px] leading-4 text-mist-500"><span className="text-mist-400">Context:</span> {conversation.facts.challenge}</p>}
              {linkedLead && (
                <div className="mt-2 grid gap-2 border-t border-white/[0.06] pt-2 sm:grid-cols-2">
                  <div><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Recommended next action</div><div className="mt-1 text-[9px] leading-4 text-mist-300">{linkedLead.assessment.nextSteps[0] ?? "Review the enquiry and assign an owner."}</div></div>
                  <div><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Missing information</div><div className="mt-1 text-[9px] leading-4 text-mist-300">{linkedLead.assessment.missing[0] ?? "No critical gaps recorded."}</div></div>
                </div>
              )}
            </div>

            <div className="mt-3 max-h-[360px] space-y-2 overflow-y-auto rounded-lg border border-white/[0.07] bg-ink-950/50 p-3" role="log" aria-label="Conversation transcript">
              {conversation.messages.length === 0 && <div className="py-6 text-center text-[9.5px] text-mist-500">Transcript removed or empty.</div>}
              {conversation.messages.map((message) => (
                <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[84%] rounded-xl px-3 py-2 text-[9.5px] leading-4", message.role === "user" ? "bg-electric-600/70 text-white" : "border border-white/[0.07] bg-white/[0.03] text-mist-300")}>
                    <div className="whitespace-pre-line">{message.content}</div>
                    <div className={cn("mt-1 font-mono text-[7px] text-white/50", message.role === "user" && "text-right")}>{formatDateTime(message.at)}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
              {linkedLead && <Link to={`/admin/leads/${linkedLead.id}`} className="btn btn-primary btn-sm">Open lead <ArrowRight size={11} /></Link>}
              {linkedHandover && <button type="button" onClick={() => { setSelectedConversationId(null); setSelectedHandoverId(linkedHandover.id); }} className="btn btn-secondary btn-sm">Open handover</button>}
              {canManage && <button type="button" className="btn btn-secondary btn-sm" onClick={() => act(() => markConciergeConversationReviewed(conversation.id, !conversation.reviewed), conversation.reviewed ? "Conversation marked unreviewed." : "Conversation marked reviewed.")}>{conversation.reviewed ? "Mark unreviewed" : "Mark reviewed"} <CheckCircle size={11} /></button>}
              {canManage && conversation.status !== "closed" && <button type="button" className="btn btn-secondary btn-sm" onClick={() => act(() => setConciergeConversationStatus(conversation.id, "closed"), "Conversation closed.")}>Close conversation</button>}
              {canManage && <button type="button" className="btn btn-secondary btn-sm text-rose-400" onClick={() => { if (window.confirm("Remove the transcript and personal details from this conversation? The lead and handover records remain.")) act(() => redactConciergeConversation(conversation.id), "Transcript and personal details redacted."); }}><Trash size={11} /> Redact transcript</button>}
              {conversation.feedback && <span className="ml-auto text-[8.5px] text-mist-600">Feedback: {conversation.feedback}</span>}
            </div>
          </div>
        )}
      </Modal>

      {/* Handover detail */}
      <Modal open={Boolean(handover)} onClose={() => setSelectedHandoverId(null)} title="Human handover" width="max-w-xl">
        {handover && (
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge status={handover.status} /><StatusBadge status={handover.urgency} /><span className="capitalize text-[9px] text-mist-500">{handover.department}</span></div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5"><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Contact</div><div className="mt-1 text-[9.5px] text-mist-200">{handover.name}</div><a href={`mailto:${handover.email}`} className="text-[9px] text-electric-300">{handover.email}</a>{handover.phone && <div className="mt-0.5 text-[9px] text-mist-500">{handover.phone}</div>}</div>
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5"><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Assigned</div><div className="mt-1 text-[9.5px] text-mist-200">{handover.assignedTo ?? "Unassigned"}</div><div className="mt-0.5 text-[8.5px] text-mist-600">{relativeTime(handover.createdAt)}</div></div>
            </div>
            <div className="mt-3 rounded-lg border border-white/[0.07] p-3"><div className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-mist-600">Reason</div><div className="mt-1 text-[9.5px] text-mist-200">{handover.reason}</div><p className="mt-1.5 text-[9px] leading-4 text-mist-500">{handover.summary}</p></div>
            {canWrite ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div><label className="field-label">Assignee</label><Select value={handover.assignedTo ?? ""} onChange={(value) => changeHandover(handover.id, handover.status, value || "Unassigned")} options={[{ value: "", label: "Unassigned" }, ...db.team.map((member) => ({ value: member.name, label: member.name }))]} label="Handover assignee" className="[&>select]:h-10" /></div>
                <div><label className="field-label">Status</label><Select value={handover.status} onChange={(value) => changeHandover(handover.id, value as ConciergeHandover["status"])} options={[{ value: "pending", label: "Pending" }, { value: "in-progress", label: "In progress" }, { value: "resolved", label: "Resolved" }]} label="Handover status" className="[&>select]:h-10" /></div>
              </div>
            ) : (
              <p className="mt-3 text-[9px] text-mist-600">Your role can view this handover but cannot change its assignment or status.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { setSelectedHandoverId(null); openConversation(handover.conversationId); }}>Open conversation <ArrowRight size={11} /></button>
              {canWrite && handover.status !== "resolved" && <button type="button" className="btn btn-secondary btn-sm" onClick={() => changeHandover(handover.id, "resolved")}>Mark resolved <CheckCircle size={11} /></button>}
              <a href={`mailto:${handover.email}?subject=${encodeURIComponent("TK Software Solutions follow-up")}`} className="btn btn-secondary btn-sm">Email contact</a>
            </div>
            <p className="mt-3 text-[8.5px] leading-4 text-mist-600">The Concierge does not claim that a human is available. Follow-up should respect the configured business hours and the contact's timezone where known.</p>
          </div>
        )}
      </Modal>

      {/* Knowledge editor */}
      <Modal open={Boolean(knowledgeEditor)} onClose={() => setKnowledgeEditor(null)} title={knowledgeEditor?.id ? "Edit knowledge entry" : "New knowledge entry"} width="max-w-2xl">
        {knowledgeEditor && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div><label className="field-label">Type</label><Select value={knowledgeEditor.type} onChange={(value) => setKnowledgeEditor({ ...knowledgeEditor, type: value as KnowledgeType })} options={KNOWLEDGE_TYPES.map((type) => ({ value: type, label: type.replace("-", " ") }))} label="Knowledge type" className="[&>select]:h-10" /></div>
              <div><label className="field-label">Published</label><div className="flex h-10 items-center gap-2 rounded-lg border border-white/[0.08] px-3"><Toggle checked={knowledgeEditor.active} onChange={(value) => setKnowledgeEditor({ ...knowledgeEditor, active: value })} label="Publish knowledge entry" /><span className="text-[9px] text-mist-400">{knowledgeEditor.active ? "Visible to the agent" : "Disabled"}</span></div></div>
            </div>
            <div><label className="field-label">Title</label><input className="input" value={knowledgeEditor.title} onChange={(event) => setKnowledgeEditor({ ...knowledgeEditor, title: event.target.value })} placeholder="Approved, factual title" /></div>
            <div><label className="field-label">Summary</label><input className="input" value={knowledgeEditor.summary} onChange={(event) => setKnowledgeEditor({ ...knowledgeEditor, summary: event.target.value })} placeholder="One-sentence answer the Concierge can use" /></div>
            <div>
              <label className="field-label">Content</label>
              <textarea rows={7} className="textarea text-[11px]" value={knowledgeEditor.content} onChange={(event) => setKnowledgeEditor({ ...knowledgeEditor, content: event.target.value })} placeholder="Approved detail. Do not include unverified claims, private client data or invented prices." />
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[8.5px] text-mist-400 hover:text-white">
                  <BookOpen size={11} /> Import approved .txt / .md
                  <input type="file" accept=".txt,.md,.csv,text/plain,text/markdown,text/csv" className="sr-only" onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    setKnowledgeEditor((current) => current ? { ...current, content: text.slice(0, 20000), title: current.title || file.name.replace(/\.[^.]+$/, "") } : current);
                    event.target.value = "";
                  }} />
                </label>
                <span className="text-[8px] text-mist-600">Text formats only in the local demo. PDFs and binary documents require the server R2 document pipeline.</span>
              </div>
            </div>
            <div><label className="field-label">Keywords</label><input className="input" value={knowledgeEditor.keywords} onChange={(event) => setKnowledgeEditor({ ...knowledgeEditor, keywords: event.target.value })} placeholder="Comma-separated: pricing, website, timeline" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="field-label">Source URL</label><input className="input" value={knowledgeEditor.url} onChange={(event) => setKnowledgeEditor({ ...knowledgeEditor, url: event.target.value })} placeholder="/services/..." /></div>
              <div><label className="field-label">Service key</label><input className="input" value={knowledgeEditor.serviceKey} onChange={(event) => setKnowledgeEditor({ ...knowledgeEditor, serviceKey: event.target.value })} placeholder="Optional, e.g. ai-automation" /></div>
            </div>
            {knowledgeEditor.id && <p className="text-[8.5px] text-mist-600">Saving creates a new version. Previous versions remain available below and in the audit log.</p>}
            {knowledgeEditor.id && db.knowledgeHistory.filter((entry) => entry.id === knowledgeEditor.id).length > 0 && (
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
                <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Previous versions</div>
                <div className="mt-2 space-y-1.5">
                  {db.knowledgeHistory.filter((entry) => entry.id === knowledgeEditor.id).slice(0, 5).map((version) => (
                    <button key={`${version.id}-${version.version}`} type="button" onClick={() => setKnowledgeEditor({ ...knowledgeEditor, title: version.title, summary: version.summary, content: version.content, keywords: version.keywords.join(", "), url: version.url ?? "", serviceKey: version.serviceKey ?? "", industrySlug: version.industrySlug ?? "" })} className="flex w-full items-center gap-2 rounded-md border border-white/[0.06] px-2 py-1.5 text-left text-[8.5px] text-mist-400 hover:bg-white/[0.03] hover:text-white">
                      <span className="font-mono text-mist-600">v{version.version}</span>
                      <span className="flex-1 truncate">{version.title}</span>
                      <span className="text-[7.5px] text-mist-600">{formatDate(version.updatedAt)}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[7.5px] text-mist-600">Click a version to load its content into the editor. Saving will create another version.</p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setKnowledgeEditor(null)}>Cancel</button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { try { saveKnowledgeEntry({ id: knowledgeEditor.id, type: knowledgeEditor.type, title: knowledgeEditor.title, summary: knowledgeEditor.summary, content: knowledgeEditor.content, keywords: knowledgeEditor.keywords.split(","), url: knowledgeEditor.url || undefined, serviceKey: knowledgeEditor.serviceKey || undefined, industrySlug: knowledgeEditor.industrySlug || undefined, active: knowledgeEditor.active }); setKnowledgeEditor(null); setFeedback("Knowledge entry saved with a new version."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not save knowledge entry."); } }}>Save entry</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

function ConfigToggle({ label, description, checked, onChange, disabled }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-white/[0.06] bg-white/[0.018] p-3">
      <div><div className="text-[10px] font-medium text-mist-200">{label}</div><div className="mt-0.5 text-[8.5px] leading-4 text-mist-500">{description}</div></div>
      <Toggle checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </div>
  );
}
