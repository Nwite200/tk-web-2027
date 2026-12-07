import { useState } from "react";
import { Check, Key, Plus, ShieldCheck, UserCircle, X } from "@phosphor-icons/react";
import { AdminPageHeader, AdminStat, Avatar, Modal, Panel, Select } from "../../components/admin/AdminUI";
import { StatusBadge } from "../../components/ui/Bits";
import { can, inviteTeamMember, setUserStatus, useCurrentUser, useDb } from "../../lib/store";
import { formatDate } from "../../lib/utils";
import type { Permission, Role } from "../../lib/types";
import { PERMISSIONS } from "../../lib/store";

const ROLES: Role[] = ["owner", "admin", "analyst", "viewer"];
const PERMISSION_LABELS: { key: Permission; label: string }[] = [
  { key: "leads:read", label: "View leads" },
  { key: "leads:write", label: "Edit leads" },
  { key: "proposals:write", label: "Manage proposals" },
  { key: "finance:read", label: "View finance" },
  { key: "finance:write", label: "Change finance" },
  { key: "ai:run", label: "Run AI agents" },
  { key: "ai:approve", label: "Approve AI output" },
  { key: "concierge:manage", label: "Manage AI Concierge" },
  { key: "analytics:read", label: "View analytics" },
  { key: "team:manage", label: "Manage team" },
  { key: "settings:manage", label: "Manage settings" },
];

export function TeamPage() {
  const db = useDb();
  const user = useCurrentUser();
  const canManage = can(user?.role, "team:manage");
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [form, setForm] = useState({ name: "", email: "", roleLabel: "", accessRole: "analyst" as Role, focus: "" });

  return (
    <>
      <AdminPageHeader
        eyebrow="Manage"
        title="Team management"
        description="Team access, roles and the permission boundaries that protect client and commercial records."
        actions={canManage ? <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus size={13} /> Invite member</button> : undefined}
      />

      {feedback && <div className="mb-3 rounded-lg border border-electric-400/20 bg-electric-500/[0.05] p-3 text-[10px] text-mist-300">{feedback}</div>}

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
        <AdminStat label="Team members" value={String(db.team.length)} hint={`${db.team.filter((member) => member.status === "active").length} active`} tone="blue" icon={<UserCircle size={13} />} />
        <AdminStat label="Privileged accounts" value={String(db.users.filter((user) => ["owner", "admin"].includes(user.role)).length)} hint="Owner and admin roles" tone="violet" icon={<ShieldCheck size={13} />} />
        <AdminStat label="MFA enrolled" value={String(db.users.filter((user) => user.mfaEnabled).length)} hint={`${db.users.length} sign-in accounts`} tone="mint" icon={<Key size={13} />} />
        <AdminStat label="Pending invites" value={String(db.team.filter((member) => member.status === "invited").length)} hint="Email delivery not configured" tone="amber" icon={<UserCircle size={13} />} />
      </div>

      <div className="mt-3 grid gap-3 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Team directory" description="Members and configured access levels" noPadding>
          <div className="divide-y divide-white/[0.05]">
            {db.team.map((member) => (
              <div key={member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Avatar name={member.name} className="h-9 w-9 text-[9px]" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="text-[10.5px] font-medium text-mist-100">{member.name}</span>{member.email === user?.email && <span className="rounded bg-electric-500/10 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.08em] text-electric-300">You</span>}</div>
                  <div className="mt-0.5 text-[8.5px] text-mist-500">{member.email} · {member.roleLabel}</div>
                  <div className="mt-0.5 text-[8px] text-mist-600">{member.focus}</div>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 font-mono text-[7.5px] uppercase tracking-[0.08em] text-mist-400">{member.accessRole}</span>
                <StatusBadge status={member.status} className="scale-[0.85]" />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Sign-in accounts" description="Authentication records available in this environment">
          <div className="space-y-2">
            {db.users.map((account) => (
              <div key={account.id} className="rounded-lg border border-white/[0.06] bg-white/[0.018] p-3">
                <div className="flex items-center gap-2.5">
                  <Avatar name={account.name} className="h-7 w-7 text-[8px]" />
                  <div className="min-w-0 flex-1"><div className="truncate text-[10px] text-mist-200">{account.name}</div><div className="text-[8px] text-mist-500">{account.email}</div></div>
                  <StatusBadge status={account.status} className="scale-[0.8]" />
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-white/[0.05] pt-2 text-[8.5px] text-mist-500">
                  <span className="flex items-center gap-1"><ShieldCheck size={10} className={account.mfaEnabled ? "text-mint-400" : "text-amber-400"} /> MFA {account.mfaEnabled ? "enrolled" : "not enrolled"}</span>
                  <span>Last active {formatDate(account.lastActiveAt)}</span>
                </div>
                {canManage && account.id !== user?.id && (
                  <button type="button" className="mt-2 text-[8px] text-rose-400 hover:text-rose-300" onClick={() => { try { setUserStatus(account.id, account.status === "active" ? "suspended" : "active"); setFeedback(`${account.name} ${account.status === "active" ? "suspended" : "reactivated"}.`); } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not update account."); } }}>
                    {account.status === "active" ? "Suspend access" : "Reactivate access"}
                  </button>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3 text-[8.5px] leading-4 text-mist-600">Demo sign-in accounts are seeded for role testing. In production, account creation and MFA enrollment are enforced server-side; invitations require an authorised owner and a configured email provider.</p>
        </Panel>
      </div>

      <Panel className="mt-3" title="Role permission matrix" description="Least-privilege defaults. Administrative actions are additionally checked server-side in production." noPadding>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead><tr className="border-b border-white/[0.07]"><th className="px-4 py-2.5 font-mono text-[8px] uppercase tracking-[0.12em] text-mist-600">Capability</th>{ROLES.map((role) => <th key={role} className="px-4 py-2.5 text-center font-mono text-[8px] uppercase tracking-[0.12em] text-mist-600">{role}</th>)}</tr></thead>
            <tbody>
              {PERMISSION_LABELS.map((permission) => (
                <tr key={permission.key} className="border-b border-white/[0.045] last:border-0">
                  <td className="px-4 py-2.5 text-[10px] text-mist-300">{permission.label}</td>
                  {ROLES.map((role) => (
                    <td key={role} className="px-4 py-2.5 text-center">
                      {PERMISSIONS[role].includes(permission.key) ? <Check size={12} className="mx-auto text-mint-400" /> : <X size={11} className="mx-auto text-mist-700" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Modal open={open} onClose={() => setOpen(false)} title="Invite a team member" width="max-w-lg">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label htmlFor="team-name" className="field-label">Full name</label><input id="team-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Name" /></div>
            <div><label htmlFor="team-email" className="field-label">Work email</label><input id="team-email" type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@tksoftwaresolutions.com" /></div>
            <div><label htmlFor="team-role" className="field-label">Role title</label><input id="team-role" className="input" value={form.roleLabel} onChange={(e) => setForm({ ...form, roleLabel: e.target.value })} placeholder="e.g. Delivery Lead" /></div>
            <div><label className="field-label">Access level</label><Select value={form.accessRole} onChange={(value) => setForm({ ...form, accessRole: value as Role })} options={ROLES.map((role) => ({ value: role, label: role }))} label="Access level" className="[&>select]:h-10" /></div>
          </div>
          <div><label htmlFor="team-focus" className="field-label">Focus</label><input id="team-focus" className="input" value={form.focus} onChange={(e) => setForm({ ...form, focus: e.target.value })} placeholder="What this person owns" /></div>
          <div className="rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 text-[9px] leading-4 text-mist-500">Invitation records are stored locally. Email delivery requires a configured provider; no email is sent in this environment. Production invites are created through the worker API with a one-time activation token.</div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={!form.name.trim() || !form.email.trim()} onClick={() => {
              try {
                const result = inviteTeamMember(form);
                setOpen(false);
                setForm({ name: "", email: "", roleLabel: "", accessRole: "analyst", focus: "" });
                setFeedback(result.note);
              } catch (error) { setFeedback(error instanceof Error ? error.message : "Could not invite member."); }
            }}>Record invitation</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
