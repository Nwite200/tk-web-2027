import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChartLineUp, Megaphone, Plus, UsersThree, Wallet } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Modal, Panel, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { HBarList } from "../../components/admin/AdminCharts";
import { addCampaign, can, updateCampaignStatus, useCurrentUser, useDb } from "../../lib/store";
import { summariseAnalytics, useAnalytics } from "../../lib/analytics";
import { formatDate, money } from "../../lib/utils";

const STATUS_OPTIONS = [
  { value: "live", label: "Live" },
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "draft", label: "Draft" },
];

export function MarketingPage() {
  const db = useDb();
  const user = useCurrentUser();
  const analytics = useAnalytics();
  const summary = summariseAnalytics(analytics, 30);
  const canManage = can(user?.role, "settings:manage");
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState({ name: "", channel: "LinkedIn", status: "draft" as const, budget: "0", start: "", end: "" });

  const totalLeads = db.campaigns.reduce((sum, campaign) => sum + campaign.leads, 0);
  const totalSpend = db.campaigns.reduce((sum, campaign) => sum + campaign.spend, 0);
  const totalConversions = db.campaigns.reduce((sum, campaign) => sum + campaign.conversions, 0);
  const channelSpend = useMemo(() => {
    const map = new Map<string, number>();
    db.campaigns.forEach((campaign) => map.set(campaign.channel, (map.get(campaign.channel) ?? 0) + campaign.spend));
    return Array.from(map, ([label, value]) => ({ label, value }));
  }, [db.campaigns]);

  return (
    <>
      <AdminPageHeader
        eyebrow="Growth"
        title="Marketing & campaigns"
        description="Campaign activity, spend and commercial attribution. Analytics remains anonymous; campaigns are not linked to individual visitor identities."
        actions={canManage ? <button type="button" onClick={() => setOpen(true)} className="btn btn-primary btn-sm"><Plus size={13} /> New campaign</button> : undefined}
      />

      {feedback && <div className="mb-3 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">{feedback}</div>}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Campaigns" value={String(db.campaigns.length)} hint={`${db.campaigns.filter((campaign) => campaign.status === "live").length} live`} tone="blue" icon={<Megaphone size={13} />} />
        <AdminStat label="Attributed leads" value={String(totalLeads)} hint="Recorded campaign leads" tone="violet" icon={<UsersThree size={13} />} />
        <AdminStat label="Spend" value={money(totalSpend, "NGN", true)} hint="Across all campaigns" tone="amber" icon={<Wallet size={13} />} />
        <AdminStat label="Conversions" value={String(totalConversions)} hint={`${totalLeads ? Math.round((totalConversions / totalLeads) * 100) : 0}% lead conversion`} tone="mint" icon={<ChartLineUp size={13} />} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Campaign register" description="Budget, spend and recorded outcomes" noPadding>
          <div className="divide-y divide-white/[0.045]">
            {db.campaigns.map((campaign) => (
              <div key={campaign.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-medium text-mist-100">{campaign.name}</span><StatusBadge status={campaign.status} className="scale-[0.85]" /></div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[8.5px] text-mist-500"><span>{campaign.channel}</span><span>·</span><span>{campaign.start ? formatDate(campaign.start) : "No start date"}{campaign.end ? ` → ${formatDate(campaign.end)}` : ""}</span></div>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage && <Select value={campaign.status} onChange={(value) => { try { updateCampaignStatus(campaign.id, value as typeof campaign.status); setFeedback("Campaign status updated."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update campaign."); } }} options={STATUS_OPTIONS} label="Campaign status" className="w-[115px]" />}
                    <div className="text-right"><div className="font-mono text-[11px] text-mist-200">{money(campaign.spend, "NGN", true)}</div><div className="text-[8px] text-mist-600">of {money(campaign.budget, "NGN", true)}</div></div>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div><div className="text-[8px] uppercase tracking-[0.08em] text-mist-600">Leads</div><div className="mt-0.5 text-[10.5px] text-mist-200">{campaign.leads}</div></div>
                  <div><div className="text-[8px] uppercase tracking-[0.08em] text-mist-600">Conversions</div><div className="mt-0.5 text-[10.5px] text-mist-200">{campaign.conversions}</div></div>
                  <div><div className="text-[8px] uppercase tracking-[0.08em] text-mist-600">Budget used</div><div className="mt-0.5 text-[10.5px] text-mist-200">{Math.round((campaign.spend / Math.max(1, campaign.budget)) * 100)}%</div></div>
                </div>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-electric-500" style={{ width: `${Math.min(100, (campaign.spend / Math.max(1, campaign.budget)) * 100)}%` }} /></div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-3">
          <Panel title="Channel spend" description="Where marketing budget is being used">
            <HBarList items={channelSpend} format={(value) => money(value, "NGN", true)} />
          </Panel>
          <Panel title="Website acquisition" description="Anonymous analytics · 30 days">
            <div className="space-y-2">
              {summary.sources.map((source) => (
                <div key={source.source} className="flex items-center justify-between text-[9.5px]"><span className="text-mist-400">{source.source}</span><span className="font-mono text-mist-500">{source.sessions} sessions · {Math.round((source.sessions / Math.max(1, summary.sessions)) * 100)}%</span></div>
              ))}
            </div>
            <div className="mt-3 border-t border-white/[0.06] pt-3"><div className="text-[8.5px] leading-4 text-mist-500">Attribution does not connect an anonymous session to a named lead. Use campaign-level trends, not individual tracking.</div></div>
            <Link to="/admin/analytics" className="mt-3 flex items-center gap-1 text-[9px] text-electric-300">Full analytics <ArrowRight size={10} /></Link>
          </Panel>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create campaign" width="max-w-lg">
        <div className="space-y-3">
          <div><label htmlFor="campaign-name" className="field-label">Campaign name</label><input id="campaign-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Q1 AI operations briefing" /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="field-label">Channel</label><Select value={form.channel} onChange={(value) => setForm({ ...form, channel: value })} options={["LinkedIn", "Email", "Events", "Content", "Search", "Referral"].map((channel) => ({ value: channel, label: channel }))} label="Channel" className="[&>select]:h-10" /></div>
            <div><label className="field-label">Status</label><Select value={form.status} onChange={(value) => setForm({ ...form, status: value as typeof form.status })} options={STATUS_OPTIONS} label="Status" className="[&>select]:h-10" /></div>
            <div><label htmlFor="campaign-budget" className="field-label">Budget (NGN)</label><input id="campaign-budget" type="number" min="0" className="input" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></div>
            <div><label htmlFor="campaign-start" className="field-label">Start date</label><input id="campaign-start" type="date" className="input" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={!form.name.trim()} onClick={() => {
              try {
                addCampaign({ name: form.name, channel: form.channel, status: form.status, budget: Number(form.budget) || 0, spend: 0, leads: 0, conversions: 0, start: form.start, end: form.end });
                setOpen(false); setForm({ name: "", channel: "LinkedIn", status: "draft", budget: "0", start: "", end: "" }); setFeedback("Campaign created.");
              } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not create campaign."); }
            }}>Create campaign</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
