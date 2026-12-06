import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle,
  Copy,
  Database,
  DeviceMobile,
  EnvelopeSimple,
  Fingerprint,
  Key,
  LockKey,
  Plugs,
  Robot,
  ShieldCheck,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import { AdminPageHeader, AdminTabs, Panel, Toggle } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import {
  beginMfaSetup,
  can,
  confirmMfaSetup,
  disableMfa,
  exportDatabase,
  resetDemoData,
  updateAgent,
  updateSettings,
  useCurrentUser,
  useDb,
} from "../../lib/store";
import { clearAnalyticsData, getConsent, getRetentionDays, setRetentionDays, useAnalytics } from "../../lib/analytics";
import { downloadFile, formatDateTime } from "../../lib/utils";
import { usePageMeta } from "../../lib/seo";

export function SettingsPage() {
  usePageMeta("Settings", "TK Client Intelligence configuration, security and data controls.");
  const db = useDb();
  const user = useCurrentUser();
  const analytics = useAnalytics();
  const [tab, setTab] = useState("organisation");
  const [feedback, setFeedback] = useState("");
  const [org, setOrg] = useState(db.settings);
  const [retention, setRetention] = useState(getRetentionDays());
  const [mfa, setMfa] = useState<{ secret: string; uri: string } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const canManage = can(user?.role, "settings:manage");
  const canTeam = can(user?.role, "team:manage");

  const saveOrg = () => {
    try {
      updateSettings(org);
      setFeedback("Organisation settings saved.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not save settings.");
    }
  };

  const startMfa = async () => {
    if (!user) return;
    try {
      const setup = await beginMfaSetup(user.id, user.email);
      setMfa(setup);
      setFeedback("");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not start MFA setup.");
    }
  };

  const verifyMfa = async () => {
    if (!mfa) return;
    setBusy(true);
    const result = await confirmMfaSetup(mfa.secret, mfaCode);
    setBusy(false);
    if (result.ok) {
      setFeedback("Multi-factor authentication enrolled. Codes are now required at sign-in.");
      setMfa(null);
      setMfaCode("");
    } else setFeedback(result.error ?? "The code did not match.");
  };

  const turnOffMfa = async () => {
    setBusy(true);
    const result = await disableMfa(password);
    setBusy(false);
    setFeedback(result.ok ? "Multi-factor authentication disabled." : result.error ?? "Could not disable MFA.");
    if (result.ok) setPassword("");
  };

  return (
    <>
      <AdminPageHeader
        eyebrow="Manage"
        title="Settings"
        description="Configuration for the organisation, security, privacy, AI agents and local demo data."
        actions={<span className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2.5 py-1 font-mono text-[8px] uppercase tracking-[0.1em] text-amber-400">Local demo mode</span>}
      />

      {feedback && (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">
          <CheckCircle size={13} className="mt-0.5 shrink-0 text-electric-300" /><span className="flex-1">{feedback}</span>
          <button type="button" onClick={() => setFeedback("")} className="text-[8px] uppercase tracking-[0.1em] text-mist-600">Dismiss</button>
        </div>
      )}

      <Panel noPadding>
        <div className="px-3 pt-2">
          <AdminTabs
            tabs={[
              { key: "organisation", label: "Organisation" },
              { key: "security", label: "Security & access" },
              { key: "privacy", label: "Analytics & privacy" },
              { key: "ai", label: "AI & integrations" },
              { key: "data", label: "Data & audit" },
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>

        <div className="p-4 md:p-5">
          {tab === "organisation" && (
            <div className="max-w-2xl">
              <h2 className="text-[13px] font-medium text-white">Organisation details</h2>
              <p className="mt-1 text-[10px] leading-5 text-mist-500">These values appear in the admin shell and are used in generated exports. Public contact details remain controlled by the site build.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div><label htmlFor="org-name" className="field-label">Organisation name</label><input id="org-name" className="input" value={org.orgName} onChange={(e) => setOrg({ ...org, orgName: e.target.value })} disabled={!canManage} /></div>
                <div><label htmlFor="org-email" className="field-label">Primary email</label><input id="org-email" type="email" className="input" value={org.primaryEmail} onChange={(e) => setOrg({ ...org, primaryEmail: e.target.value })} disabled={!canManage} /></div>
                <div><label htmlFor="org-phone" className="field-label">Phone</label><input id="org-phone" className="input" value={org.phone} onChange={(e) => setOrg({ ...org, phone: e.target.value })} disabled={!canManage} /></div>
                <div><label htmlFor="org-whatsapp" className="field-label">WhatsApp</label><input id="org-whatsapp" className="input" value={org.whatsapp} onChange={(e) => setOrg({ ...org, whatsapp: e.target.value })} disabled={!canManage} /></div>
                <div className="sm:col-span-2"><label htmlFor="org-address" className="field-label">Base</label><input id="org-address" className="input" value={org.address} onChange={(e) => setOrg({ ...org, address: e.target.value })} disabled={!canManage} /></div>
                <div><label htmlFor="org-notify" className="field-label">Lead notification email</label><input id="org-notify" className="input" value={org.notifyEmail} onChange={(e) => setOrg({ ...org, notifyEmail: e.target.value })} disabled={!canManage} /></div>
                <div><label htmlFor="org-currency" className="field-label">Default reporting currency</label><select id="org-currency" className="select" value={org.defaultCurrency} onChange={(e) => setOrg({ ...org, defaultCurrency: e.target.value as typeof org.defaultCurrency })} disabled={!canManage}><option value="NGN">NGN</option><option value="USD">USD</option><option value="GBP">GBP</option></select></div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <button type="button" className="btn btn-primary btn-sm" onClick={saveOrg} disabled={!canManage}>Save organisation settings</button>
                {!canManage && <span className="text-[9px] text-mist-600">Owner access required.</span>}
              </div>
              <div className="mt-5 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 text-[9px] leading-4 text-mist-500">The seeded phone number is a placeholder. Replace it with a verified business number before production. Public site details should be updated in the same deployment.</div>
            </div>
          )}

          {tab === "security" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-white"><Fingerprint size={16} className="text-electric-300" /> Multi-factor authentication</h2>
                <p className="mt-1 text-[10px] leading-5 text-mist-500">MFA is enforced per account when enrolled. Privileged production accounts should be required to enroll by server policy.</p>
                <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  {user?.mfaEnabled ? (
                    <div>
                      <div className="flex items-center gap-2"><StatusBadge status="active" /><span className="text-[11px] font-medium text-mist-200">MFA is enabled</span></div>
                      <p className="mt-2 text-[9.5px] leading-4 text-mist-500">Sign-in now requires a current six-digit code from your authenticator app.</p>
                      <div className="mt-3 flex gap-2">
                        <input type="password" className="input h-9 text-[10px]" placeholder="Confirm password to disable" value={password} onChange={(e) => setPassword(e.target.value)} />
                        <button type="button" className="btn btn-secondary btn-sm h-9" onClick={turnOffMfa} disabled={!password || busy}>Disable</button>
                      </div>
                    </div>
                  ) : mfa ? (
                    <div>
                      <div className="text-[10px] text-mist-300">Add this account to your authenticator app using the key below, then enter the current code.</div>
                      <div className="mt-3 rounded-lg border border-white/[0.08] bg-ink-950/60 p-3">
                        <div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">Manual setup key</div>
                        <div className="mt-1 break-all font-mono text-[11px] text-electric-300">{mfa.secret}</div>
                        <button type="button" className="mt-2 flex items-center gap-1 text-[8px] text-mist-400 hover:text-white" onClick={() => navigator.clipboard.writeText(mfa.secret)}><Copy size={10} /> Copy key</button>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <input inputMode="numeric" maxLength={6} className="input h-9 text-center font-mono tracking-[0.3em]" value={mfaCode} onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" />
                        <button type="button" className="btn btn-primary btn-sm h-9" onClick={verifyMfa} disabled={mfaCode.length !== 6 || busy}>Verify</button>
                        <button type="button" className="btn btn-secondary btn-sm h-9" onClick={() => { setMfa(null); setMfaCode(""); }}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2"><StatusBadge status="pending" /><span className="text-[10.5px] text-mist-300">Not enrolled</span></div>
                      <p className="mt-2 text-[9px] leading-4 text-mist-500">Enrolling adds a second factor to this account immediately. This is recommended for owners and administrators.</p>
                      <button type="button" className="btn btn-primary btn-sm mt-3" onClick={startMfa}><Key size={12} /> Enroll MFA</button>
                    </div>
                  )}
                </div>

                <div className="mt-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div><div className="text-[10.5px] font-medium text-mist-200">Require MFA for administrators</div><div className="mt-1 text-[9px] leading-4 text-mist-500">Production server policy. Demo accounts can still sign in until enrolled.</div></div>
                    <Toggle checked={db.settings.mfaRequiredForAdmins} onChange={(value) => { try { updateSettings({ mfaRequiredForAdmins: value }); setFeedback("MFA policy updated."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update policy."); } }} label="Require MFA for administrators" disabled={!canManage} />
                  </div>
                </div>
              </div>

              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-white"><ShieldCheck size={16} className="text-mint-400" /> Access control</h2>
                <div className="mt-4 space-y-2">
                  {[
                    { label: "Your role", value: user?.role ?? "—" },
                    { label: "Session", value: "Browser session · expires after 8 hours" },
                    { label: "Permissions enforced", value: "In interface and repository actions" },
                    { label: "Public separation", value: "Admin routes require a valid session" },
                    { label: "Audit log", value: `${db.audit.length} recorded actions` },
                  ].map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2.5"><span className="text-[9.5px] text-mist-500">{row.label}</span><span className="text-[9.5px] text-mist-200">{row.value}</span></div>
                  ))}
                </div>
                <div className="mt-3 rounded-lg border border-rose-400/15 bg-rose-400/[0.04] p-3 text-[9px] leading-4 text-mist-500">
                  <span className="font-medium text-rose-400">Demo limitation:</span> browser-local auth cannot provide the same guarantees as server-side session management. The production worker implements PBKDF2 password hashing, session tokens, role checks, rate limiting and audit logging.
                </div>
                <Link to="/admin/team" className="mt-3 inline-flex items-center gap-1 text-[9px] text-electric-300">View role matrix <ArrowRight size={10} /></Link>
              </div>
            </div>
          )}

          {tab === "privacy" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-white"><ShieldCheck size={16} className="text-mint-400" /> Analytics and consent</h2>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2.5"><span className="text-[9.5px] text-mist-500">Current consent (this browser)</span><span className={`text-[9.5px] ${getConsent() === "granted" ? "text-mint-400" : getConsent() === "denied" ? "text-amber-400" : "text-mist-400"}`}>{getConsent() ?? "not chosen"}</span></div>
                  <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2.5"><span className="text-[9.5px] text-mist-500">Recorded sessions</span><span className="font-mono text-[9.5px] text-mist-200">{analytics.sessions.length}</span></div>
                  <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2.5"><span className="text-[9.5px] text-mist-500">Recorded events</span><span className="font-mono text-[9.5px] text-mist-200">{analytics.events.length}</span></div>
                </div>
                <div className="mt-4">
                  <label htmlFor="retention" className="field-label">Analytics retention (days)</label>
                  <div className="flex gap-2"><input id="retention" type="number" min={30} max={730} className="input h-9" value={retention} onChange={(e) => setRetention(Number(e.target.value))} disabled={!canManage} /><button type="button" className="btn btn-secondary btn-sm h-9" disabled={!canManage} onClick={() => { setRetentionDays(retention); setFeedback(`Analytics retention set to ${retention} days.`); }}>Save</button></div>
                  <p className="field-hint">Between 30 and 730 days. Pruning runs when data is written or retention is changed.</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => window.dispatchEvent(new Event("tk:open-consent"))}>Open cookie preferences</button>
                  <Link to="/privacy" className="btn btn-secondary btn-sm">Privacy policy</Link>
                  {canManage && <button type="button" className="btn btn-secondary btn-sm text-rose-400" onClick={() => { if (window.confirm("Clear all local analytics and sample data? This cannot be undone.")) { clearAnalyticsData(); setFeedback("Analytics data cleared."); } }}><Trash size={12} /> Clear analytics</button>}
                </div>
              </div>
              <div>
                <h2 className="text-[13px] font-medium text-white">Data collection principles</h2>
                <div className="mt-4 space-y-2">
                  {[
                    "Anonymous session identifier only. No name, email or IP address is stored in the analytics dataset.",
                    "No fingerprinting, session recording, advertising pixels or cross-site identifiers.",
                    "Approximate region is derived from timezone, not precise geolocation.",
                    "Analytics is off until the visitor grants consent; essential storage remains functional.",
                    "Retention is enforced locally and configurable within the permitted window.",
                    "Anonymous analytics cannot be linked to a named lead record.",
                  ].map((line) => <div key={line} className="flex gap-2 rounded-lg border border-white/[0.06] bg-white/[0.018] p-2.5 text-[9px] leading-4 text-mist-400"><Check size={11} className="mt-0.5 shrink-0 text-mint-400" />{line}</div>)}
                </div>
              </div>
            </div>
          )}

          {tab === "ai" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-white"><Robot size={16} className="text-royal-400" /> AI provider</h2>
                <div className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-4">
                  <div className="flex items-center gap-2"><WarningCircle size={14} className="text-amber-400" /><span className="text-[10.5px] font-medium text-mist-200">Not configured</span></div>
                  <p className="mt-2 text-[9px] leading-4 text-mist-500">The local scoring and assessment engine is active. Narrative generation, proposal prose and flexible management summaries require a server-side provider key. No successful connection is simulated.</p>
                </div>
                <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#050419] p-4">
                  <div className="font-mono text-[8px] uppercase tracking-[0.12em] text-mist-600">Required server configuration</div>
                  <pre className="mt-2 overflow-x-auto text-[9px] leading-5 text-mist-300">{`AI_PROVIDER_API_KEY=<secret>
AI_PROVIDER_BASE_URL=<provider endpoint>
AI_MODEL=<approved model>
AI_MAX_MONTHLY_USD=<budget cap>`}</pre>
                  <div className="mt-2 text-[8.5px] leading-4 text-mist-600">Set via `wrangler secret put` for the worker. Never expose these values in the browser or commit them to the repository.</div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/admin/ai-intelligence" className="btn btn-secondary btn-sm">Agent governance <ArrowRight size={11} /></Link>
                  <Link to="/admin/proposals" className="btn btn-secondary btn-sm">Proposal workflow</Link>
                </div>
              </div>

              <div>
                <h2 className="text-[13px] font-medium text-white">Agent status</h2>
                <div className="mt-4 space-y-1.5">
                  {db.agents.map((agent) => (
                    <div key={agent.id} className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2.5">
                      <span className={`h-1.5 w-1.5 rounded-full ${agent.enabled ? "bg-mint-400" : "bg-mist-600"}`} />
                      <span className="flex-1 truncate text-[9.5px] text-mist-300">{agent.name}</span>
                      {agent.requiresApproval && <span className="rounded bg-amber-400/10 px-1 py-0.5 font-mono text-[7px] uppercase tracking-[0.08em] text-amber-400">Approval</span>}
                      <Toggle checked={agent.enabled} onChange={(value) => { try { updateAgent(agent.id, { enabled: value }); setFeedback(`${agent.name} ${value ? "enabled" : "disabled"}.`); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update agent."); } }} label={agent.name} disabled={!canManage} />
                    </div>
                  ))}
                </div>
                <h3 className="mt-4 text-[10px] font-medium text-mist-200">Integration status</h3>
                <div className="mt-2 space-y-1.5">
                  {[
                    { icon: EnvelopeSimple, label: "Transactional email", note: "Not connected · RESEND_API_KEY required" },
                    { icon: DeviceMobile, label: "WhatsApp notifications", note: "Not connected · provider credentials required" },
                    { icon: Plugs, label: "Payment reconciliation", note: "Not connected · PAYSTACK_SECRET_KEY required" },
                    { icon: Database, label: "Server persistence (D1)", note: "Local demo only · D1 binding required in production" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2"><item.icon size={13} className="text-mist-500" /><span className="text-[9.5px] text-mist-300">{item.label}</span><span className="ml-auto text-[8px] text-mist-600">{item.note}</span></div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "data" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-white"><Database size={16} className="text-electric-300" /> Local data</h2>
                <p className="mt-1 text-[10px] leading-5 text-mist-500">This demo persists records in browser localStorage. It is not a substitute for D1 in production. Export before clearing or moving browsers.</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {[
                    { label: "Leads", value: db.leads.length },
                    { label: "Clients", value: db.clients.length },
                    { label: "Projects", value: db.projects.length },
                    { label: "Proposals", value: db.proposals.length },
                    { label: "Audit entries", value: db.audit.length },
                    { label: "Analytics events", value: analytics.events.length },
                  ].map((item) => <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.018] p-3"><div className="font-mono text-[8px] uppercase tracking-[0.1em] text-mist-600">{item.label}</div><div className="mt-1 text-[14px] font-medium text-mist-100">{item.value}</div></div>)}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {canManage && <button type="button" className="btn btn-secondary btn-sm" onClick={() => { try { downloadFile(`tk-client-intelligence-export-${new Date().toISOString().slice(0, 10)}.json`, exportDatabase(), "application/json"); setFeedback("Workspace export prepared."); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not export workspace."); } }}><Database size={12} /> Export workspace JSON</button>}
                  {canManage && <button type="button" className="btn btn-secondary btn-sm text-rose-400" onClick={() => { if (window.confirm("Reset all local demo records to the original seed? New assessments and edits in this browser will be lost.")) { resetDemoData(); setFeedback("Demo data reset. Reloading..."); setTimeout(() => window.location.reload(), 600); } }}><Trash size={12} /> Reset demo data</button>}
                </div>
                <div className="mt-4 rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 text-[9px] leading-4 text-mist-500">Demo reset does not affect the public website content. Production data lives in D1 with scheduled exports and tested restoration. Backups are not claimed until restoration has been verified.</div>
              </div>
              <div>
                <h2 className="flex items-center gap-2 text-[13px] font-medium text-white"><ShieldCheck size={16} className="text-mint-400" /> Audit log</h2>
                <p className="mt-1 text-[10px] text-mist-500">Most recent {Math.min(8, db.audit.length)} of {db.audit.length} recorded actions.</p>
                <div className="mt-3 space-y-1.5">
                  {db.audit.slice(0, 8).map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-white/[0.06] bg-white/[0.018] px-3 py-2">
                      <div className="flex items-center gap-2"><span className="font-mono text-[8px] text-electric-300">{entry.action}</span><span className="truncate text-[9px] text-mist-400">{entry.target}</span><span className="ml-auto shrink-0 text-[7.5px] text-mist-600">{formatDateTime(entry.at)}</span></div>
                      <div className="mt-0.5 flex items-center gap-2 text-[7.5px] text-mist-600"><span>{entry.actor}</span>{entry.meta && <span className="truncate">· {entry.meta}</span>}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2 text-[8px] text-mist-600"><LockKey size={10} /> Audit records are append-only within this demo store.</div>
              </div>
            </div>
          )}
        </div>
      </Panel>

      <div className="mt-3 rounded-lg border border-white/[0.06] bg-white/[0.015] p-3 text-[8.5px] leading-4 text-mist-600">
        Configuration requirements and deployment steps are documented in <span className="text-mist-400">docs/DEPLOYMENT.md</span>. Secrets are set on the server, never in the browser. This local environment does not claim that external providers are connected.
      </div>
    </>
  );
}
