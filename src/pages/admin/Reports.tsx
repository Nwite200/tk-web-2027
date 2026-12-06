import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, ChartBar, Copy, DownloadSimple, FileText, Printer, Robot, Sparkle } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Panel, ProgressBar } from "../../components/admin/AdminUI";
import { financeSummary, getExecutiveMetrics, managementReport, pipelineStages } from "../../lib/metrics";
import { summariseAnalytics, useAnalytics } from "../../lib/analytics";
import { useDb } from "../../lib/store";
import { formatDateTime, money } from "../../lib/utils";

export function ReportsPage() {
  const db = useDb();
  const analytics = useAnalytics();
  const summary = summariseAnalytics(analytics, 30);
  const finance = financeSummary(db);
  const metrics = getExecutiveMetrics(db, summary);
  const [generatedAt, setGeneratedAt] = useState(new Date());
  const report = managementReport(db, summary, finance);
  const stages = pipelineStages(db);

  const markdown = [
    `# TK Software Solutions — Management report`,
    ``,
    `Generated: ${formatDateTime(generatedAt)}`,
    `Source: authorised internal records (demo workspace)`,
    ``,
    `## Executive summary`,
    report.summary,
    ``,
    ...report.sections.map((section) => `## ${section.title}\n\n${section.body}\n`),
    `## Priorities`,
    ...report.priorities.map((priority) => `- ${priority.title}: ${priority.detail}`),
    ``,
    `---`,
    `Prepared from local demo records. Not a statutory financial report.`,
  ].join("\n");

  const copy = async () => {
    await navigator.clipboard.writeText(markdown);
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Intelligence"
        title="Reports"
        description="A management view assembled from authorised records. Deterministic summaries are available now; narrative generation requires a configured AI provider."
        actions={
          <>
            <button type="button" onClick={() => setGeneratedAt(new Date())} className="btn btn-secondary btn-sm"><Sparkle size={12} /> Regenerate</button>
            <button type="button" onClick={copy} className="btn btn-secondary btn-sm"><Copy size={12} /> Copy</button>
            <button type="button" onClick={() => { const win = window.open("", "_blank", "width=900,height=900"); if (!win) return; win.document.write(`<pre style="font-family:Helvetica,Arial,sans-serif;white-space:pre-wrap;padding:40px;line-height:1.6;font-size:12px">${markdown.replace(/</g, "&lt;")}</pre>`); win.document.close(); win.focus(); win.print(); }} className="btn btn-primary btn-sm"><Printer size={12} /> Print</button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Report value" value={money(metrics.pipeline, "NGN", true)} hint="Estimated active pipeline" tone="violet" icon={<ChartBar size={13} />} />
        <AdminStat label="Collected" value={money(finance.collected, "NGN", true)} hint="Paid invoices to date" tone="mint" icon={<ChartBar size={13} />} />
        <AdminStat label="Active projects" value={String(metrics.activeProjects)} hint="Excludes live and on-hold" tone="blue" icon={<ChartBar size={13} />} />
        <AdminStat label="Assessments completed" value={String(summary.assessmentCompletes)} hint="Last 30 days (includes sample)" tone="cyan" icon={<ChartBar size={13} />} />
      </div>

      <div className="mt-3 flex flex-col gap-2 rounded-lg border border-royal-400/15 bg-royal-500/[0.04] p-3 text-[9.5px] text-mist-500 sm:flex-row sm:items-center">
        <Robot size={13} className="shrink-0 text-royal-400" />
        <span>Management Intelligence Assistant is in deterministic mode. Provider narrative is not configured. This report does not invent missing facts; unknown or incomplete areas remain explicit.</span>
        <Link to="/admin/settings" className="ml-auto shrink-0 text-royal-400 hover:text-white">Configure provider →</Link>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.5fr_1fr]">
        <Panel noPadding>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-electric-400/20 bg-electric-500/10 text-electric-300"><FileText size={16} /></span>
              <div><div className="text-[12px] font-medium text-mist-100">Management report</div><div className="mt-0.5 font-mono text-[8px] text-mist-600">Generated {formatDateTime(generatedAt)} · Internal</div></div>
            </div>
            <span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-1 font-mono text-[7.5px] uppercase tracking-[0.1em] text-amber-400">Demo records</span>
          </div>
          <div className="p-5">
            <h2 className="text-lg font-semibold text-white">Executive summary</h2>
            <p className="mt-2 text-[11px] leading-6 text-mist-300">{report.summary}</p>
            <div className="mt-5 space-y-5">
              {report.sections.map((section) => (
                <div key={section.title}>
                  <h3 className="flex items-center gap-2 text-[11px] font-medium text-mist-100"><span className="h-1 w-1 rounded-full bg-electric-400" /> {section.title}</h3>
                  <p className="mt-1.5 text-[10px] leading-5 text-mist-500">{section.body}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-mist-600">Priority attention</div>
              <div className="mt-3 space-y-2">
                {report.priorities.map((priority, index) => (
                  <div key={index} className="flex items-start gap-2 text-[9.5px] leading-4 text-mist-400"><span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${priority.tone === "danger" ? "bg-rose-400" : priority.tone === "warning" ? "bg-amber-400" : priority.tone === "success" ? "bg-mint-400" : "bg-electric-300"}`} />{priority.title}: {priority.detail}</div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-[8px] leading-4 text-mist-600">This report is a management aid, not audited financial information. Figures are from seeded demonstration records and locally captured activity.</p>
          </div>
        </Panel>

        <div className="space-y-3">
          <Panel title="Pipeline at a glance" description="Current commercial stages">
            <div className="space-y-3">
              {stages.map((stage) => (
                <div key={stage.key}>
                  <div className="flex justify-between text-[9px]"><span className="text-mist-500">{stage.label}</span><span className="font-mono text-mist-300">{stage.count} · {money(stage.value, "NGN", true)}</span></div>
                  <ProgressBar value={Math.min(100, (stage.count / Math.max(1, db.leads.length)) * 100)} className="mt-1.5" tone={stage.key === "won" ? "mint" : stage.key === "proposal" ? "amber" : "electric"} />
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Report export" description="Useful formats for internal sharing">
            <div className="space-y-2">
              <button type="button" onClick={() => { const blobUrl = URL.createObjectURL(new Blob([markdown], { type: "text/markdown" })); const a = document.createElement("a"); a.href = blobUrl; a.download = `tk-management-report-${generatedAt.toISOString().slice(0, 10)}.md`; a.click(); URL.revokeObjectURL(blobUrl); }} className="flex w-full items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3 text-[10px] text-mist-300 transition hover:bg-white/[0.04]"><DownloadSimple size={14} className="text-electric-300" /> Download Markdown</button>
              <button type="button" onClick={copy} className="flex w-full items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3 text-[10px] text-mist-300 transition hover:bg-white/[0.04]"><Copy size={14} className="text-electric-300" /> Copy to clipboard</button>
              <Link to="/admin/finance" className="flex w-full items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3 text-[10px] text-mist-300 transition hover:bg-white/[0.04]"><ArrowRight size={14} className="text-electric-300" /> Open finance detail</Link>
            </div>
          </Panel>
          <Panel title="Data sources" description="What this report can and cannot see">
            <ul className="space-y-2 text-[9px] leading-4 text-mist-500">
              <li>Includes: leads, assessments, projects, tasks, proposals, invoices, expenses, campaigns and first-party analytics.</li>
              <li>Excludes: external accounting ledgers, bank balances, live payment provider data and staff time records.</li>
              <li>Anonymous analytics cannot be attributed to named leads.</li>
              <li>AI narrative is disabled until a server-side provider is configured.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
