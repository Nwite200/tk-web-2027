import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChartLineUp, CursorClick, DeviceMobile, DownloadSimple, Eye, ShieldCheck, Sparkle, Trash, UsersThree } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Panel } from "../../components/admin/AdminUI";
import { AreaChart, Donut, HBarList } from "../../components/admin/AdminCharts";
import { clearAnalyticsData, getConsent, getRetentionDays, summariseAnalytics, useAnalytics } from "../../lib/analytics";
import { can, useCurrentUser, useDb } from "../../lib/store";
import { downloadFile, toCsv } from "../../lib/utils";

export function AnalyticsPage() {
  const analytics = useAnalytics();
  const db = useDb();
  const user = useCurrentUser();
  const [days, setDays] = useState(30);
  const summary = summariseAnalytics(analytics, days);
  const consent = getConsent();
  const canManage = can(user?.role, "settings:manage");
  const topSource = summary.sources[0];
  const mobileShare = summary.sessions ? Math.round(((summary.devices.find((device) => device.device === "Mobile")?.sessions ?? 0) / summary.sessions) * 100) : 0;
  const topPage = summary.topPages[0];

  const exportEvents = () => {
    const rows = analytics.events.slice(-2000).map((event) => ({
      timestamp: event.ts,
      type: event.type,
      name: event.name,
      path: event.path,
      session: event.sessionId,
      sample: event.sample ? "yes" : "no",
    }));
    downloadFile("tk-analytics-events.csv", toCsv(rows), "text/csv");
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Intelligence"
        title="Website analytics"
        description="Privacy-conscious first-party analytics for commercial decisions: acquisition, content interest, device context and the assessment funnel."
        actions={
          <>
            <div className="inline-flex rounded-full border border-white/10 bg-white/[0.02] p-1">
              {[7, 30].map((range) => (
                <button key={range} type="button" onClick={() => setDays(range)} className={`rounded-full px-3 py-1 text-[9.5px] ${days === range ? "bg-white/10 text-white" : "text-mist-500"}`}>{range} days</button>
              ))}
            </div>
            <button type="button" onClick={exportEvents} className="btn btn-secondary btn-sm"><DownloadSimple size={12} /> Export</button>
          </>
        }
      />

      <div className="mb-3 flex flex-col gap-2 rounded-lg border border-white/[0.07] bg-white/[0.015] p-3 text-[9.5px] text-mist-500 sm:flex-row sm:items-center">
        <ShieldCheck size={13} className="shrink-0 text-mint-400" />
        <span>First-party only. No fingerprinting, session recording or cross-site advertising cookies. Consent: <strong className={consent === "granted" ? "text-mint-400" : consent === "denied" ? "text-amber-400" : "text-mist-400"}>{consent ?? "not yet chosen"}</strong>. Retention: {getRetentionDays()} days.</span>
        <Link to="/admin/settings" className="ml-auto shrink-0 text-electric-300 hover:text-white">Manage privacy →</Link>
      </div>

      {summary.sampleCount > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] px-3 py-2 text-[9.5px] text-mist-500">
          <span className="rounded-full bg-amber-400/15 px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-[0.1em] text-amber-400">Sample included</span>
          This view includes {summary.sampleCount} seeded demonstration sessions to make the dashboard useful before live traffic. Sessions from this browser are added alongside. Sample data can be cleared in Settings.
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        <AdminStat label="Sessions" value={String(summary.sessions)} hint={`${summary.avgPages} pages / session`} tone="blue" icon={<UsersThree size={13} />} />
        <AdminStat label="Page views" value={String(summary.pageViews)} hint={`${days}-day window`} tone="violet" icon={<Eye size={13} />} />
        <AdminStat label="CTA clicks" value={String(summary.ctaClicks)} hint="Tracked intent signals" tone="cyan" icon={<CursorClick size={13} />} />
        <AdminStat label="Assessments started" value={String(summary.assessmentStarts)} hint="Assessment funnel entry" tone="blue" icon={<ChartLineUp size={13} />} />
        <AdminStat label="Completed" value={String(summary.assessmentCompletes)} hint="Submitted assessments" tone="mint" icon={<Sparkle size={13} />} />
        <AdminStat label="Completion rate" value={`${summary.conversionRate}%`} hint="Started → completed" tone={summary.conversionRate >= 50 ? "mint" : "amber"} icon={<ChartLineUp size={13} />} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Traffic" description="Page views per day · all consented first-party events plus sample data" action={<span className="font-mono text-[8px] text-mist-600">{days}D</span>}>
          <AreaChart
            values={summary.daily.map((row) => row.views)}
            labels={summary.daily.filter((_, index) => index % Math.max(1, Math.floor(summary.daily.length / 6)) === 0).map((row) => new Date(row.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }))}
            height={190}
            format={(value) => `${value} views`}
          />
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3">
            <div><div className="text-[8px] uppercase tracking-[0.08em] text-mist-600">Top source</div><div className="mt-1 text-[11px] text-mist-200">{topSource?.source ?? "No data"} <span className="text-[8px] text-mist-600">{topSource ? Math.round((topSource.sessions / Math.max(1, summary.sessions)) * 100) : 0}%</span></div></div>
            <div><div className="text-[8px] uppercase tracking-[0.08em] text-mist-600">Mobile share</div><div className="mt-1 text-[11px] text-mist-200">{mobileShare}%</div></div>
            <div><div className="text-[8px] uppercase tracking-[0.08em] text-mist-600">Most viewed</div><div className="mt-1 truncate text-[11px] text-mist-200">{topPage?.path ?? "—"}</div></div>
          </div>
        </Panel>

        <Panel title="Acquisition" description="Session source mix">
          <Donut
            segments={summary.sources.map((source, index) => ({
              label: source.source,
              value: source.sessions,
              color: ["#5b8dff", "#9a7bff", "#55c9ff", "#48dda4", "#f5b85a"][index % 5],
            }))}
            centerValue={String(summary.sessions)}
            centerLabel="sessions"
          />
          <div className="mt-4 border-t border-white/[0.06] pt-3">
            <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Device context</div>
            <div className="mt-2 flex flex-wrap gap-3">
              {summary.devices.map((device) => (
                <div key={device.device} className="flex items-center gap-1.5 text-[9px] text-mist-400"><DeviceMobile size={11} className="text-mist-600" />{device.device} <span className="font-mono text-mist-600">{Math.round((device.sessions / Math.max(1, summary.sessions)) * 100)}%</span></div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <Panel title="Assessment funnel" description="From anonymous visit to submitted brief">
          <div className="space-y-3">
            {[
              { label: "Sessions", value: summary.sessions, tone: "bg-electric-500" },
              { label: "CTA clicks", value: summary.ctaClicks, tone: "bg-cyan-400" },
              { label: "Started assessment", value: summary.assessmentStarts, tone: "bg-royal-500" },
              { label: "Completed assessment", value: summary.assessmentCompletes, tone: "bg-mint-400" },
            ].map((step) => {
              const width = summary.sessions ? Math.max(3, (step.value / summary.sessions) * 100) : 3;
              return (
                <div key={step.label}>
                  <div className="flex justify-between text-[9px]"><span className="text-mist-500">{step.label}</span><span className="font-mono text-mist-300">{step.value}</span></div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.06]"><div className={`h-full rounded-full ${step.tone}`} style={{ width: `${Math.min(100, width)}%` }} /></div>
                </div>
              );
            })}
          </div>
          <p className="mt-4 border-t border-white/[0.06] pt-3 text-[8.5px] leading-4 text-mist-500">Funnel drop-off is a commercial signal. A high CTA rate with low completion suggests the assessment feels too long or unclear. Review the completed briefs before assuming traffic quality is the problem.</p>
        </Panel>

        <Panel title="Top pages" description="Content interest by page views">
          <HBarList
            items={summary.topPages.map((page) => ({ label: page.path === "/" ? "Home" : page.path, value: page.views }))}
            format={(value) => `${value}`}
          />
        </Panel>

        <Panel title="Regions" description="Approximate timezone region · no precise location stored">
          <HBarList
            items={summary.regions.map((region) => ({ label: region.region, value: region.sessions, color: "bg-royal-500" }))}
            format={(value) => `${value} sessions`}
          />
          <div className="mt-4 border-t border-white/[0.06] pt-3">
            <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Campaign attribution</div>
            <div className="mt-2 space-y-1.5">
              {summary.campaigns.length === 0 && <div className="text-[9px] text-mist-600">No UTM campaigns recorded in this window.</div>}
              {summary.campaigns.map((campaign) => (
                <div key={campaign.campaign} className="flex items-center justify-between text-[9px]"><span className="truncate text-mist-400">{campaign.campaign}</span><span className="font-mono text-mist-500">{campaign.sessions} sessions · {campaign.conversions} completed</span></div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-2">
        <Panel title="Commercial read" description="What the data is useful for">
          <div className="space-y-2">
            {[
              { title: `${topSource?.source ?? "Direct"} is the leading acquisition source`, body: `${topSource ? Math.round((topSource.sessions / Math.max(1, summary.sessions)) * 100) : 0}% of sessions in this window. Compare lead quality by source before increasing spend.` },
              { title: `${mobileShare}% of sessions are on mobile`, body: mobileShare >= 55 ? "Mobile deserves first-class treatment in both the public site and the assessment experience." : "Desktop is significant, but the assessment must remain fully usable on mobile." },
              { title: `Assessment completion is ${summary.conversionRate}%`, body: summary.conversionRate < 45 ? "Review friction in the assessment. Fewer required fields or clearer expectations may improve completion." : "Completion is healthy. Focus on response time and lead follow-up rather than form changes." },
            ].map((item) => (
              <div key={item.title} className="rounded-lg border border-white/[0.06] bg-white/[0.018] p-3">
                <div className="text-[10px] font-medium text-mist-200">{item.title}</div>
                <p className="mt-1 text-[9px] leading-4 text-mist-500">{item.body}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Campaign performance" description="Marketing records and attribution signals">
          <div className="space-y-2">
            {db.campaigns.map((campaign) => (
              <div key={campaign.name} className="rounded-lg border border-white/[0.06] bg-white/[0.018] p-3">
                <div className="flex items-center justify-between gap-2"><span className="text-[10px] font-medium text-mist-200">{campaign.name}</span><span className="text-[8px] text-mist-500">{campaign.channel}</span></div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[8.5px]"><span className="text-mist-500">{campaign.leads} leads</span><span className="text-mist-500">{campaign.conversions} conversions</span><span className="font-mono text-mist-500">{Math.round((campaign.spend / Math.max(1, campaign.budget)) * 100)}% budget</span></div>
              </div>
            ))}
            {analytics.sessions.length > 0 && <div className="text-[8.5px] leading-4 text-mist-600">Attribution is approximate and based on anonymous UTM parameters. It does not link a visitor to a named lead.</div>}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
            <span className="text-[8.5px] text-mist-600">Marketing records live in the marketing module.</span>
            <Link to="/admin/marketing" className="text-[9px] text-electric-300">Open marketing <ArrowRight size={10} className="ml-1 inline" /></Link>
          </div>
        </Panel>
      </div>

      <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3 text-[9px] text-mist-500 sm:flex-row sm:items-center">
        <span>Analytics records are anonymous and retained for {getRetentionDays()} days by default. No personal identifiers are used.</span>
        <div className="flex gap-3">
          <Link to="/privacy" className="text-electric-300 hover:text-white">Privacy policy</Link>
          {canManage && <button type="button" className="flex items-center gap-1 text-rose-400 hover:text-rose-300" onClick={() => { if (window.confirm("Clear all local analytics data, including sample data? This cannot be undone.")) { clearAnalyticsData(); } }}><Trash size={11} /> Clear data</button>}
        </div>
      </div>
    </>
  );
}
