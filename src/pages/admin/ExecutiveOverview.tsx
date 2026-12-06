import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChatCircleDots,
  CheckCircle,
  CurrencyCircleDollar,
  FileText,
  FolderOpen,
  Lightning,
  Robot,
  TrendUp,
  UsersThree,
  WarningCircle,
  Wallet,
} from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Panel, ProgressBar, ScoreBadge } from "../../components/admin/AdminUI";
import { AreaChart, HBarList } from "../../components/admin/AdminCharts";
import { aiPriorityInsights, financeSummary, getExecutiveMetrics, pipelineStages, projectHealth, toNgn } from "../../lib/metrics";
import { summariseAnalytics, useAnalytics } from "../../lib/analytics";
import { useDb } from "../../lib/store";
import { formatDate, money, relativeTime } from "../../lib/utils";
import { StatusBadge } from "../../components/ui/Bits";

export function ExecutiveOverviewPage() {
  const db = useDb();
  const analytics = useAnalytics();
  const summary = summariseAnalytics(analytics, 30);
  const metrics = getExecutiveMetrics(db, summary);
  const finance = financeSummary(db);
  const stages = pipelineStages(db);
  const insights = aiPriorityInsights(db);
  const upcomingFollowUps = db.leads
    .filter((lead) => lead.followUpAt && !["won", "lost"].includes(lead.status))
    .sort((a, b) => new Date(a.followUpAt!).getTime() - new Date(b.followUpAt!).getTime())
    .slice(0, 4);
  const pendingApprovals = db.approvals.filter((approval) => approval.status === "pending");
  const openTasks = db.tasks.filter((task) => task.status !== "done");

  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - i));
    return { key: date.toISOString().slice(0, 7), label: date.toLocaleDateString("en-GB", { month: "short" }) };
  });
  const invoiceSeries = months.map((month) =>
    db.invoices
      .filter((invoice) => invoice.issued.slice(0, 7) === month.key)
      .reduce((sum, invoice) => sum + toNgn(invoice.amount, invoice.currency), 0),
  );

  return (
    <>
      <AdminPageHeader
        eyebrow="Executive"
        title="Overview"
        description={`Live operating snapshot for ${db.settings.orgName}. Demo records are combined with any assessments captured in this browser.`}
        actions={
          <>
            <Link to="/admin/reports" className="btn btn-secondary btn-sm">Management report</Link>
            <Link to="/admin/leads" className="btn btn-primary btn-sm">Open leads <ArrowRight size={13} /></Link>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-3.5 py-2.5 text-[10px] text-mist-400">
        <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-amber-400">Demo data</span>
        <span>Seeded for demonstration. Figures are not live company records. New project assessments appear here immediately.</span>
        <span className="ml-auto hidden font-mono text-[8.5px] text-mist-600 sm:inline">Updated {relativeTime(new Date())}</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-5">
        <AdminStat label="Total enquiries" value={String(metrics.totalEnquiries)} hint="All recorded enquiries" icon={<ChatCircleDots size={13} />} tone="blue" />
        <AdminStat label="Qualified leads" value={String(metrics.qualifiedLeads)} hint="Qualified + proposal stage" icon={<CheckCircle size={13} />} tone="cyan" />
        <AdminStat label="High priority" value={String(metrics.highPriority)} hint="Score 78+ and active" icon={<Lightning size={13} />} tone="violet" />
        <AdminStat label="Estimated pipeline" value={money(metrics.pipeline, "NGN", true)} hint="Active lead midpoints" icon={<TrendUp size={13} />} tone="violet" />
        <AdminStat label="Won contracts" value={String(metrics.wonContracts)} hint="Converted opportunities" icon={<CheckCircle size={13} />} tone="mint" />
        <AdminStat label="Revenue collected" value={money(finance.collected, "NGN", true)} hint="Paid invoices" icon={<Wallet size={13} />} tone="mint" />
        <AdminStat label="Active projects" value={String(metrics.activeProjects)} hint="Excludes live and on-hold" icon={<FolderOpen size={13} />} tone="blue" />
        <AdminStat label="Pending proposals" value={String(db.proposals.filter((proposal) => ["draft", "pending-approval", "sent"].includes(proposal.status)).length)} hint="Draft through sent" icon={<FileText size={13} />} tone="amber" />
        <AdminStat label="Recurring revenue" value={money(metrics.recurring, "NGN", true)} hint="Annualised client ARR" icon={<CurrencyCircleDollar size={13} />} tone="cyan" />
        <AdminStat label="Overdue follow-ups" value={String(metrics.overdueFollowUps)} hint="Past scheduled follow-up" icon={<WarningCircle size={13} />} tone="rose" />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.55fr_1fr]">
        <Panel
          title="Revenue and collection"
          description="Invoice value by issue month · Naira equivalent"
          action={<span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-mist-600">Last 6 months</span>}
        >
          <div className="flex flex-wrap items-end gap-6">
            <div>
              <div className="text-[9px] uppercase tracking-[0.1em] text-mist-600">Collected</div>
              <div className="mt-1 text-2xl font-semibold tracking-tight text-white">{money(finance.collected, "NGN")}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-[0.1em] text-mist-600">Outstanding</div>
              <div className="mt-1 text-lg font-medium text-amber-400">{money(finance.expected, "NGN")}</div>
            </div>
            <div className="ml-auto flex items-center gap-4 text-[9px] text-mist-500">
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-electric-400" />Invoiced value</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-mint-400" />Paid share {finance.collected + finance.expected > 0 ? Math.round((finance.collected / (finance.collected + finance.expected)) * 100) : 0}%</span>
            </div>
          </div>
          <div className="mt-4">
            <AreaChart values={invoiceSeries} labels={months.map((month) => month.label)} format={(value) => money(value, "NGN", true)} height={160} />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">
            {[
              { label: "Recurring (annual)", value: money(metrics.recurring, "NGN", true) },
              { label: "Overdue", value: money(finance.overdue, "NGN", true), tone: "text-rose-400" },
              { label: "Recorded expenses", value: money(finance.expenses, "NGN", true) },
            ].map((item) => (
              <div key={item.label}>
                <div className="text-[8.5px] uppercase tracking-[0.08em] text-mist-600">{item.label}</div>
                <div className={`mt-1 text-[13px] font-medium ${item.tone ?? "text-mist-200"}`}>{item.value}</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="AI lead intelligence"
          description="Signals requiring human attention"
          action={<Link to="/admin/ai-intelligence" className="text-[9.5px] text-electric-300 hover:text-white">Open</Link>}
        >
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-royal-400/15 bg-royal-500/[0.06] px-3 py-2">
            <Robot size={13} className="text-royal-400" />
            <span className="text-[9.5px] text-mist-400">Rule-based scoring active · provider narrative {db.settings.aiProviderConfigured ? "configured" : "not configured"}</span>
          </div>
          <div className="space-y-2">
            {insights.map((insight, index) => (
              <Link
                key={index}
                to={insight.leadId ? `/admin/leads/${insight.leadId}` : "/admin/ai-intelligence"}
                className="flex gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 transition hover:border-white/[0.12] hover:bg-white/[0.03]"
              >
                <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${insight.tone === "danger" ? "bg-rose-400" : insight.tone === "warning" ? "bg-amber-400" : insight.tone === "success" ? "bg-mint-400" : "bg-electric-300"}`} />
                <div className="min-w-0">
                  <div className="text-[10.5px] font-medium text-mist-200">{insight.title}</div>
                  <div className="mt-0.5 line-clamp-2 text-[9.5px] leading-4 text-mist-500">{insight.detail}</div>
                </div>
                <ArrowUpRight size={11} className="ml-auto shrink-0 text-mist-600" />
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <Panel title="Pipeline by stage" description="Counts and estimated value" action={<Link to="/admin/crm" className="text-[9.5px] text-electric-300 hover:text-white">CRM</Link>}>
          <HBarList
            items={stages.map((stage) => ({
              label: `${stage.label} · ${stage.count}`,
              value: stage.value,
              color: stage.key === "won" ? "bg-mint-400" : stage.key === "proposal" ? "bg-amber-400" : "bg-electric-500",
            }))}
            format={(value) => money(value, "NGN", true)}
          />
          <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[9.5px]">
            <span className="text-mist-500">Lead conversion</span>
            <span className="font-mono text-mint-400">{metrics.conversion}%</span>
          </div>
        </Panel>

        <Panel title="Delivery health" description="Active projects and risks" action={<Link to="/admin/projects" className="text-[9.5px] text-electric-300 hover:text-white">Projects</Link>}>
          <div className="space-y-2.5">
            {db.projects.filter((project) => project.status !== "live").slice(0, 4).map((project) => {
              const health = projectHealth(project);
              return (
                <Link key={project.id} to="/admin/projects" className="block rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 transition hover:bg-white/[0.03]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[10.5px] text-mist-200">{project.name}</span>
                    <span className={`shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-[0.08em] ${health === "at-risk" ? "bg-rose-400/10 text-rose-400" : health === "attention" ? "bg-amber-400/10 text-amber-400" : "bg-mint-400/10 text-mint-400"}`}>{health.replace("-", " ")}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-2"><ProgressBar value={project.progress} className="flex-1" tone={health === "at-risk" ? "rose" : health === "attention" ? "amber" : "mint"} /><span className="font-mono text-[8.5px] text-mist-500">{project.progress}%</span></div>
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[9.5px]">
            <span className="text-mist-500">{openTasks.length} open tasks</span>
            <Link to="/admin/tasks" className="text-electric-300 hover:text-white">View tasks</Link>
          </div>
        </Panel>

        <Panel title="Assessment funnel" description="First-party analytics · last 30 days" action={<Link to="/admin/analytics" className="text-[9.5px] text-electric-300 hover:text-white">Analytics</Link>}>
          <div className="space-y-3">
            {[
              { label: "Sessions", value: summary.sessions, width: 100, color: "bg-electric-500" },
              { label: "CTA clicks", value: summary.ctaClicks, width: summary.sessions ? Math.max(6, (summary.ctaClicks / summary.sessions) * 100) : 6, color: "bg-cyan-400" },
              { label: "Assessments started", value: summary.assessmentStarts, width: summary.sessions ? Math.max(4, (summary.assessmentStarts / summary.sessions) * 100) : 4, color: "bg-royal-500" },
              { label: "Assessments completed", value: summary.assessmentCompletes, width: summary.sessions ? Math.max(3, (summary.assessmentCompletes / summary.sessions) * 100) : 3, color: "bg-mint-400" },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-[9.5px]"><span className="text-mist-500">{row.label}</span><span className="font-mono text-mist-300">{row.value}</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full rounded-full ${row.color}`} style={{ width: `${Math.min(100, row.width)}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[9.5px]">
            <span className="text-mist-500">Start → completion</span>
            <span className="font-mono text-mint-400">{summary.conversionRate}%</span>
          </div>
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Recent activity" description="Across clients, leads, proposals and AI" action={<span className="font-mono text-[8.5px] text-mist-600">Live workspace</span>} noPadding>
          <div className="divide-y divide-white/[0.045]">
            {db.activity.slice(0, 7).map((event) => (
              <div key={event.id} className="flex items-start gap-3 px-4 py-2.5">
                <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${event.kind === "ai" ? "bg-royal-400" : event.kind === "finance" ? "bg-amber-400" : event.kind === "project" ? "bg-cyan-400" : "bg-electric-400"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] text-mist-300"><span className="text-mist-100">{event.actor}</span> {event.action.toLowerCase()}</p>
                  <p className="mt-0.5 truncate text-[9px] text-mist-600">{event.target}</p>
                </div>
                <span className="shrink-0 font-mono text-[8px] text-mist-600">{relativeTime(event.at)}</span>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-3">
          <Panel title="Approval queue" description={`${pendingApprovals.length} item${pendingApprovals.length === 1 ? "" : "s"} awaiting a human decision`} action={<Link to="/admin/ai-intelligence" className="text-[9.5px] text-electric-300">Review</Link>}>
            {pendingApprovals.length === 0 ? (
              <div className="py-6 text-center text-[10.5px] text-mist-500">No pending approvals.</div>
            ) : (
              <div className="space-y-2">
                {pendingApprovals.slice(0, 3).map((approval) => (
                  <div key={approval.id} className="rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-2.5">
                    <div className="text-[10px] font-medium text-mist-200">{approval.title}</div>
                    <div className="mt-0.5 text-[8.5px] text-mist-500">Requested by {approval.requestedBy}</div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Follow-ups" description="Scheduled next actions" action={<Link to="/admin/leads" className="text-[9.5px] text-electric-300">Leads</Link>}>
            {upcomingFollowUps.length === 0 ? (
              <div className="py-6 text-center text-[10.5px] text-mist-500">No follow-ups scheduled.</div>
            ) : (
              <div className="space-y-2">
                {upcomingFollowUps.map((lead) => {
                  const overdue = lead.followUpAt ? new Date(lead.followUpAt).getTime() < Date.now() : false;
                  return (
                    <Link key={lead.id} to={`/admin/leads/${lead.id}`} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 transition hover:bg-white/[0.03]">
                      <div className="min-w-0">
                        <div className="truncate text-[10px] text-mist-200">{lead.contact.company}</div>
                        <div className="mt-0.5 text-[8.5px] text-mist-500">{formatDate(lead.followUpAt!, { day: "2-digit", month: "short" })}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <ScoreBadge score={lead.score} />
                        {overdue && <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.015] p-3">
        <UsersThree size={14} className="text-electric-300" />
        <span className="text-[10px] text-mist-500">Signed in as a privileged user. All changes are written to the internal audit log.</span>
        <span className="ml-auto flex items-center gap-1.5 text-[9px] text-mist-600"><StatusBadge status="active" className="scale-90" /> System operational</span>
      </div>
    </>
  );
}
