import { useSyncExternalStore } from "react";
import type {
  AdminUser,
  AppSettings,
  AssessmentInput,
  AuthSession,
  Database,
  Lead,
  LeadNote,
  LeadStatus,
  Permission,
  Proposal,
  Role,
  Task,
} from "./types";
import { createSeedDatabase } from "./seed";
import { scoreEnquiry, BUDGET_RANGES, SERVICE_REQUIREMENTS } from "./scoring";
import { duplicateKey, validateAssessment } from "./validation";
import { generateTotpSecret, hashPassword, randomHex, totpUri, verifyTotp } from "./crypto";
import { formatPrice } from "../data/pricing";
import { formatDate, leadRef, randomId, safeParse } from "./utils";

const DB_KEY = "tk.db.v3";
const SESSION_KEY = "tk.session.v1";
const PENDING_KEY = "tk.auth.pending.v1";
const SUBMISSIONS_KEY = "tk.submissions.v1";

export const PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    "leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write",
    "proposals:read", "proposals:write", "finance:read", "finance:write", "team:manage",
    "settings:manage", "ai:run", "ai:approve", "analytics:read",
  ],
  admin: [
    "leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write",
    "proposals:read", "proposals:write", "finance:read", "ai:run", "ai:approve", "analytics:read",
  ],
  analyst: [
    "leads:read", "leads:write", "clients:read", "projects:read", "proposals:read", "proposals:write", "ai:run", "analytics:read",
  ],
  viewer: [
    "leads:read", "clients:read", "projects:read", "proposals:read", "finance:read", "analytics:read",
  ],
};

function loadDb(): Database {
  if (typeof localStorage === "undefined") return createSeedDatabase();
  const stored = safeParse<Database | null>(localStorage.getItem(DB_KEY), null);
  if (stored && stored.version === 1 && Array.isArray(stored.leads) && Array.isArray(stored.users)) return stored;
  const seed = createSeedDatabase();
  localStorage.setItem(DB_KEY, JSON.stringify(seed));
  return seed;
}

let db: Database = loadDb();
let session: AuthSession | null = loadSession();
const listeners = new Set<() => void>();
const authListeners = new Set<() => void>();

function loadSession(): AuthSession | null {
  if (typeof sessionStorage === "undefined") return null;
  const stored = safeParse<AuthSession | null>(sessionStorage.getItem(SESSION_KEY), null);
  if (!stored) return null;
  if (stored.expiresAt < Date.now()) {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
  return stored;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function notifyAuth() {
  authListeners.forEach((listener) => listener());
}

function persist() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (error) {
    console.warn("TK data could not be persisted locally.", error);
  }
  notify();
}

function commit(next: Database) {
  db = next;
  persist();
}

export function subscribeDb(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getDbSnapshot() {
  return db;
}

export function useDb(): Database {
  return useSyncExternalStore(subscribeDb, getDbSnapshot, getDbSnapshot);
}

export function subscribeAuth(listener: () => void) {
  authListeners.add(listener);
  return () => authListeners.delete(listener);
}

export function getSessionSnapshot() {
  return session;
}

export function useSession(): AuthSession | null {
  return useSyncExternalStore(subscribeAuth, getSessionSnapshot, getSessionSnapshot);
}

export function currentUser(): AdminUser | null {
  if (!session) return null;
  return db.users.find((user) => user.id === session?.userId) ?? null;
}

export function useCurrentUser(): AdminUser | null {
  const active = useSession();
  const database = useDb();
  return active ? database.users.find((user) => user.id === active.userId) ?? null : null;
}

export function can(role: Role | undefined, permission: Permission) {
  if (!role) return false;
  return PERMISSIONS[role].includes(permission);
}

function requirePermission(permission: Permission): AdminUser {
  const user = currentUser();
  if (!user || !can(user.role, permission)) {
    throw new Error("You do not have permission to perform this action.");
  }
  return user;
}

function addAudit(next: Database, actor: string, action: string, target: string, meta?: string): Database {
  return {
    ...next,
    audit: [
      { id: randomId("au_"), at: new Date().toISOString(), actor, action, target, meta },
      ...next.audit,
    ].slice(0, 300),
  };
}

function addActivity(next: Database, actor: string, action: string, target: string, kind: Database["activity"][number]["kind"]): Database {
  return {
    ...next,
    activity: [
      { id: randomId("ac_"), at: new Date().toISOString(), actor, action, target, kind },
      ...next.activity,
    ].slice(0, 120),
  };
}

function updateLeadInDb(next: Database, id: string, updater: (lead: Lead) => Lead): Database {
  return {
    ...next,
    leads: next.leads.map((lead) => (lead.id === id ? { ...updater(lead), updatedAt: new Date().toISOString() } : lead)),
  };
}

// ---------------------------------------------------------------------------
// Authentication
// ---------------------------------------------------------------------------

export type LoginResult =
  | { ok: true }
  | { ok: false; error: string }
  | { ok: false; mfaRequired: true; email: string };

export async function signIn(email: string, password: string, code?: string): Promise<LoginResult> {
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((candidate) => candidate.email.toLowerCase() === normalized);
  if (!user || user.status !== "active") {
    return { ok: false, error: "The email or password is incorrect." };
  }
  const hash = await hashPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash) {
    return { ok: false, error: "The email or password is incorrect." };
  }
  if (user.mfaEnabled) {
    if (!code) {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email: normalized, expiresAt: Date.now() + 5 * 60_000 }));
      return { ok: false, mfaRequired: true, email: normalized };
    }
    const valid = user.mfaSecret ? await verifyTotp(user.mfaSecret, code) : false;
    if (!valid) return { ok: false, error: "That verification code is not valid. Try the current code from your authenticator." };
  }

  const active: AuthSession = {
    userId: user.id,
    role: user.role,
    token: randomHex(24),
    expiresAt: Date.now() + 8 * 3_600_000,
    mfaVerified: user.mfaEnabled,
  };
  session = active;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(active));
  sessionStorage.removeItem(PENDING_KEY);

  const next = addAudit(
    { ...db, users: db.users.map((u) => (u.id === user.id ? { ...u, lastActiveAt: new Date().toISOString() } : u)) },
    user.name,
    "auth.login",
    "Admin console",
    `${user.role} session; MFA ${user.mfaEnabled ? "verified" : "not enrolled"}`,
  );
  commit(addActivity(next, user.name, "Signed in to the admin console", "Lagos, NG", "auth"));
  notifyAuth();
  return { ok: true };
}

export function signOut() {
  if (session) {
    const user = currentUser();
    if (user) {
      commit(addAudit(db, user.name, "auth.logout", "Admin console"));
    }
  }
  session = null;
  sessionStorage.removeItem(SESSION_KEY);
  notifyAuth();
}

export function getPendingMfaEmail(): string | null {
  const pending = safeParse<{ email: string; expiresAt: number } | null>(sessionStorage.getItem(PENDING_KEY), null);
  if (!pending || pending.expiresAt < Date.now()) return null;
  return pending.email;
}

export async function beginMfaSetup(userId: string, email: string) {
  const user = currentUser();
  if (!user || (user.id !== userId && !can(user.role, "team:manage"))) {
    throw new Error("You cannot change MFA for this account.");
  }
  const secret = generateTotpSecret();
  return { secret, uri: totpUri(secret, email) };
}

export async function confirmMfaSetup(secret: string, code: string) {
  const user = currentUser();
  if (!user) throw new Error("Sign in to continue.");
  const valid = await verifyTotp(secret, code);
  if (!valid) return { ok: false, error: "The code did not match. Check your device time and try again." };
  commit(
    addAudit(
      { ...db, users: db.users.map((u) => (u.id === user.id ? { ...u, mfaEnabled: true, mfaSecret: secret } : u)) },
      user.name,
      "auth.mfa_enrolled",
      user.email,
    ),
  );
  if (session) {
    session = { ...session, mfaVerified: true };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
  notifyAuth();
  return { ok: true };
}

export async function disableMfa(password: string) {
  const user = currentUser();
  if (!user) throw new Error("Sign in to continue.");
  const hash = await hashPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash) return { ok: false, error: "Password is incorrect." };
  commit(
    addAudit(
      { ...db, users: db.users.map((u) => (u.id === user.id ? { ...u, mfaEnabled: false, mfaSecret: undefined } : u)) },
      user.name,
      "auth.mfa_disabled",
      user.email,
    ),
  );
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Public project assessment
// ---------------------------------------------------------------------------

export interface SubmitMeta {
  honeypot?: string;
  startedAt?: number;
}

export interface SubmitResult {
  ok: boolean;
  lead?: Lead;
  error?: string;
  reference?: string;
}

function recentSubmissions(): { key: string; at: number }[] {
  return safeParse<{ key: string; at: number }[]>(localStorage.getItem(SUBMISSIONS_KEY), []);
}

export function submitAssessment(input: AssessmentInput, meta: SubmitMeta = {}): SubmitResult {
  if (meta.honeypot) return { ok: false, error: "We could not verify this submission. Please refresh and try again." };
  if (meta.startedAt && Date.now() - meta.startedAt < 4_000) {
    return { ok: false, error: "Please take a moment to complete the form, then try again." };
  }
  const errors = validateAssessment(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, error: "Some required information is missing or invalid." };
  }

  const now = Date.now();
  const recent = recentSubmissions().filter((entry) => now - entry.at < 86_400_000);
  if (recent.length >= 5) {
    return { ok: false, error: "Too many submissions from this browser today. Please email hello@tksoftwaresolutions.com." };
  }
  const key = duplicateKey(input);
  if (recent.some((entry) => entry.key === key && now - entry.at < 30 * 60_000)) {
    return { ok: false, error: "This assessment has already been submitted. We will be in touch shortly." };
  }

  const assessment = scoreEnquiry(input);
  const lead: Lead = {
    id: randomId("ld_"),
    ref: leadRef(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    contact: input.contact,
    business: input.business,
    services: input.services,
    challenge: input.challenge,
    budget: input.budget,
    meeting: input.meeting,
    status: "new",
    owner: "Samuel Okafor",
    source: input.source ?? "Project assessment",
    score: assessment.score,
    classification: assessment.classification,
    assessment,
    tags: [input.business.industry, ...input.services.map((s) => SERVICE_REQUIREMENTS[s]?.label ?? s)],
    notes: [],
    consent: input.consent,
  };

  let next: Database = { ...db, leads: [lead, ...db.leads] };
  next = addActivity(next, "System", "New project assessment received", lead.contact.company || lead.contact.name, "lead");
  next = addAudit(next, "System", "assessment.created", lead.ref, `Classification: ${lead.classification}; score ${lead.score}/100`);
  commit(next);

  const updated = [...recent, { key, at: now }];
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(updated.slice(-20)));
  return { ok: true, lead, reference: lead.ref };
}

export function findLeadByRef(ref: string): Lead | undefined {
  return db.leads.find((lead) => lead.ref.toUpperCase() === ref.toUpperCase());
}

export interface ContactEnquiry {
  name: string;
  email: string;
  company: string;
  country: string;
  topic: string;
  message: string;
  consent: boolean;
}

export function submitContactEnquiry(input: ContactEnquiry, honeypot = ""): { ok: boolean; error?: string; reference?: string } {
  if (honeypot) return { ok: false, error: "We could not verify this submission. Please refresh and try again." };
  if (!input.name.trim() || !input.email.trim() || !input.message.trim() || !input.consent) {
    return { ok: false, error: "Please complete your name, email, message and consent." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email)) return { ok: false, error: "Enter a valid email address." };
  if (input.message.trim().length < 20) return { ok: false, error: "Please add a little more detail so we can route your message." };

  const now = Date.now();
  const recent = recentSubmissions().filter((entry) => now - entry.at < 3_600_000);
  if (recent.length >= 5) return { ok: false, error: "Too many messages from this browser. Please try again later." };
  const key = `contact::${input.email.trim().toLowerCase()}`;
  if (recent.some((entry) => entry.key === key && now - entry.at < 10 * 60_000)) {
    return { ok: false, error: "We have already received this message. We will be in touch shortly." };
  }

  const serviceMap: Record<string, string> = {
    "Website": "website",
    "Mobile application": "mobile",
    "Custom software": "custom",
    "AI and automation": "ai",
    "Cloud engineering": "cloud",
    "Consultancy": "consultancy",
    "Training": "training",
    "General enquiry": "not-sure",
  };
  const service = serviceMap[input.topic] ?? "not-sure";
  const assessmentInput: AssessmentInput = {
    contact: { name: input.name, email: input.email, phone: "Not provided", company: input.company || "Not provided", country: input.country, website: "" },
    business: { industry: "Other", size: "Not specified", stage: "Not specified", systems: "Not specified" },
    services: [service],
    challenge: {
      problem: input.message,
      currentProcess: "Provided through the general contact form.",
      notWorking: "Provided through the general contact form.",
      success: "To be clarified during a discovery conversation.",
    },
    budget: { range: "not-sure", currency: "NGN", start: "Not sure yet", delivery: "Flexible / to be agreed" },
    meeting: { preference: "Email", notes: "" },
    consent: input.consent,
    source: "Contact form",
  };
  const assessment = scoreEnquiry(assessmentInput);
  const lead: Lead = {
    id: randomId("ld_"),
    ref: leadRef(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    contact: assessmentInput.contact,
    business: assessmentInput.business,
    services: [service],
    challenge: assessmentInput.challenge,
    budget: assessmentInput.budget,
    meeting: assessmentInput.meeting,
    status: "new",
    owner: "Unassigned",
    source: "Contact form",
    score: assessment.score,
    classification: assessment.classification,
    assessment,
    tags: ["Contact form", input.topic],
    notes: [{ id: randomId("n_"), createdAt: new Date().toISOString(), author: "System", body: `Contact form message: ${input.message}`, kind: "note" }],
    consent: input.consent,
  };
  let next: Database = { ...db, leads: [lead, ...db.leads] };
  next = addActivity(next, "System", "New contact enquiry", lead.contact.company || lead.contact.name, "lead");
  next = addAudit(next, "System", "contact.enquiry_created", lead.ref, `Topic: ${input.topic}`);
  commit(next);
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([...recent, { key, at: now }].slice(-20)));
  return { ok: true, reference: lead.ref };
}

// ---------------------------------------------------------------------------
// Lead management
// ---------------------------------------------------------------------------

export function updateLeadStatus(leadId: string, status: LeadStatus, note?: string) {
  const user = requirePermission("leads:write");
  let target: Lead | undefined;
  let next = updateLeadInDb(db, leadId, (lead) => {
    target = lead;
    return {
      ...lead,
      status,
      notes: note
        ? [{ id: randomId("n_"), createdAt: new Date().toISOString(), author: user.name, body: note, kind: "status" as const }, ...lead.notes]
        : lead.notes,
    };
  });
  if (!target) return;
  next = addAudit(next, user.name, "lead.status_changed", target.contact.company || target.ref, `${target.status} → ${status}`);
  next = addActivity(next, user.name, `Moved a lead to ${status}`, target.contact.company || target.contact.name, "lead");
  commit(next);
}

export function addLeadNote(leadId: string, body: string, kind: LeadNote["kind"] = "note") {
  const user = requirePermission("leads:write");
  if (!body.trim()) return;
  const next = updateLeadInDb(db, leadId, (lead) => ({
    ...lead,
    notes: [{ id: randomId("n_"), createdAt: new Date().toISOString(), author: user.name, body: body.trim(), kind }, ...lead.notes],
  }));
  commit(addAudit(next, user.name, "lead.note_added", leadId));
}

export function assignLead(leadId: string, owner: string) {
  const user = requirePermission("leads:write");
  const next = addAudit(updateLeadInDb(db, leadId, (lead) => ({ ...lead, owner })), user.name, "lead.assigned", leadId, `Assigned to ${owner}`);
  commit(next);
}

export function scheduleFollowUp(leadId: string, followUpAt: string) {
  const user = requirePermission("leads:write");
  const next = addAudit(updateLeadInDb(db, leadId, (lead) => ({ ...lead, followUpAt })), user.name, "lead.follow_up_scheduled", leadId, followUpAt);
  commit(next);
}

export function rerunLeadAssessment(leadId: string) {
  const user = requirePermission("ai:run");
  const lead = db.leads.find((item) => item.id === leadId);
  if (!lead) throw new Error("Lead not found.");
  const input: AssessmentInput = {
    contact: lead.contact,
    business: lead.business,
    services: lead.services,
    challenge: lead.challenge,
    budget: lead.budget,
    meeting: lead.meeting,
    consent: lead.consent,
    source: lead.source,
  };
  const assessment = scoreEnquiry(input);
  let next = updateLeadInDb(db, leadId, (item) => ({
    ...item,
    assessment,
    score: assessment.score,
    classification: assessment.classification,
    notes: [
      { id: randomId("n_"), createdAt: new Date().toISOString(), author: "Lead Intelligence Agent", body: `Assessment recalculated: ${assessment.score}/100 (${assessment.classification}).`, kind: "ai" },
      ...item.notes,
    ],
  }));
  next = addAudit(next, user.name, "ai.lead_assessment_ran", lead.ref, `Rule engine; score ${assessment.score}`);
  next = addActivity(next, "Lead Intelligence Agent", "Reassessed a lead", lead.contact.company, "ai");
  commit(next);
  return assessment;
}

function suggestedProposalAmount(lead: Lead): number {
  const midpoint = BUDGET_RANGES[lead.budget.currency].find((range) => range.value === lead.budget.range)?.ngn ?? null;
  if (midpoint) return midpoint;
  const requirements = lead.services.map((service) => SERVICE_REQUIREMENTS[service]?.minNgn ?? 250_000);
  const total = requirements.reduce((sum, value) => sum + value, 0);
  const currencyMultiplier = lead.budget.currency === "USD" ? 1 / 1550 : lead.budget.currency === "GBP" ? 1 / 1950 : 1;
  const raw = total * currencyMultiplier;
  if (lead.budget.currency === "NGN") return Math.ceil(raw / 50_000) * 50_000;
  return Math.ceil(raw / 500) * 500;
}

export function createProposalFromLead(leadId: string): Proposal {
  const user = requirePermission("proposals:write");
  const lead = db.leads.find((item) => item.id === leadId);
  if (!lead) throw new Error("Lead not found.");
  const amount = suggestedProposalAmount(lead);
  const proposal: Proposal = {
    id: randomId("ps_"),
    ref: `TK-P-${new Date().getFullYear()}-${String(db.proposals.length + 46).padStart(3, "0")}`,
    leadId,
    title: `${lead.contact.company || lead.contact.name} — ${lead.services.map((s) => SERVICE_REQUIREMENTS[s]?.label ?? s).join(" & ")}`,
    amount,
    currency: lead.budget.currency,
    status: "draft",
    createdAt: new Date().toISOString(),
    validUntil: new Date(Date.now() + 30 * 86_400_000).toISOString(),
    scope: [
      "Discovery and requirements confirmation",
      ...lead.services.map((s) => `${SERVICE_REQUIREMENTS[s]?.label ?? s} implementation`),
      "Testing, launch and handover",
      "30 days post-launch support",
    ],
    preparedBy: user.name,
  };
  let next: Database = { ...db, proposals: [proposal, ...db.proposals] };
  next = updateLeadInDb(next, leadId, (item) => ({
    ...item,
    notes: [
      { id: randomId("n_"), createdAt: new Date().toISOString(), author: user.name, body: `Draft proposal ${proposal.ref} created at ${formatPrice(amount, proposal.currency)}.`, kind: "note" },
      ...item.notes,
    ],
  }));
  next = addAudit(next, user.name, "proposal.draft_created", proposal.ref, `${formatPrice(amount, proposal.currency)}; from lead ${lead.ref}`);
  commit(addActivity(next, user.name, "Created a proposal draft", proposal.ref, "proposal"));
  return proposal;
}

export function submitProposalForApproval(proposalId: string) {
  const user = requirePermission("proposals:write");
  const proposal = db.proposals.find((p) => p.id === proposalId);
  if (!proposal) throw new Error("Proposal not found.");
  if (proposal.status !== "draft") throw new Error("Only draft proposals can be submitted for approval.");
  let next: Database = {
    ...db,
    proposals: db.proposals.map((p) => (p.id === proposalId ? { ...p, status: "pending-approval" } : p)),
    approvals: [
      {
        id: randomId("ap_"),
        createdAt: new Date().toISOString(),
        type: "proposal",
        title: `Approve proposal ${proposal.ref}`,
        requestedBy: user.name,
        detail: `${proposal.title}. Amount: ${formatPrice(proposal.amount, proposal.currency)}. Human approval is required before this proposal can be sent.`,
        status: "pending",
        proposalId,
      },
      ...db.approvals,
    ],
  };
  next = addAudit(next, user.name, "proposal.submitted_for_approval", proposal.ref);
  commit(addActivity(next, user.name, "Submitted a proposal for approval", proposal.ref, "proposal"));
}

export function markProposalSent(proposalId: string) {
  const user = requirePermission("proposals:write");
  const proposal = db.proposals.find((p) => p.id === proposalId);
  if (!proposal) throw new Error("Proposal not found.");
  if (proposal.status !== "approved") throw new Error("A proposal must be approved by an authorised reviewer before it can be marked as sent.");
  const next = addAudit(
    { ...db, proposals: db.proposals.map((p) => (p.id === proposalId ? { ...p, status: "sent" } : p)) },
    user.name,
    "proposal.marked_sent",
    proposal.ref,
    "No email provider connected; sending is manual.",
  );
  commit(addActivity(next, user.name, "Marked a proposal as sent", proposal.ref, "proposal"));
}

export function generateOutreachDraft(leadId: string) {
  const user = requirePermission("ai:run");
  const agent = db.agents.find((a) => a.id === "business-development");
  if (!agent?.enabled) throw new Error("The Business Development Assistant is disabled in agent settings.");
  const lead = db.leads.find((item) => item.id === leadId);
  if (!lead) throw new Error("Lead not found.");
  const firstName = lead.contact.name.split(" ")[0];
  const draft = `Hi ${firstName},\n\nThank you for sharing the challenge ${lead.contact.company || "your team"} is working through. Based on what you described, the most useful next step is a focused discovery conversation to confirm the outcome, constraints and the smallest sensible first phase.\n\nI have noted your preference for a ${lead.meeting.preference.toLowerCase()}. Would a 30-minute session in the next few working days be useful? We will come prepared with relevant questions rather than a generic presentation.\n\nBest regards,\n${user.name}\nTK Software Solutions`;
  const approval: Database["approvals"][number] = {
    id: randomId("ap_"),
    createdAt: new Date().toISOString(),
    type: "message",
    title: `Review follow-up draft for ${lead.contact.company || lead.contact.name}`,
    requestedBy: "Business Development Assistant",
    detail: "External message prepared from the approved enquiry record. Review before sending. No email provider is connected, so sending remains manual.",
    status: "pending",
    leadId,
    payload: draft,
  };
  let next: Database = { ...db, approvals: [approval, ...db.approvals] };
  next = updateLeadInDb(next, leadId, (item) => ({
    ...item,
    notes: [{ id: randomId("n_"), createdAt: new Date().toISOString(), author: "Business Development Assistant", body: "Follow-up draft prepared and queued for human approval.", kind: "ai" }, ...item.notes],
  }));
  next = addAudit(next, user.name, "ai.outreach_draft_created", lead.ref, "Awaiting human approval; no message sent");
  commit(addActivity(next, "Business Development Assistant", "Prepared an outreach draft for review", lead.contact.company, "ai"));
  return approval;
}

export function resolveApproval(approvalId: string, decision: "approved" | "rejected", note = "") {
  const user = requirePermission("ai:approve");
  const approval = db.approvals.find((a) => a.id === approvalId);
  if (!approval) throw new Error("Approval not found.");
  if (approval.status !== "pending") throw new Error("This approval has already been resolved.");
  let next: Database = {
    ...db,
    approvals: db.approvals.map((a) =>
      a.id === approvalId ? { ...a, status: decision, reviewedBy: user.name, reviewedAt: new Date().toISOString(), reviewNote: note } : a,
    ),
  };
  if (decision === "approved" && approval.proposalId) {
    next = {
      ...next,
      proposals: next.proposals.map((proposal) =>
        proposal.id === approval.proposalId
          ? { ...proposal, status: "approved", approval: { approvedBy: user.name, approvedAt: new Date().toISOString(), note } }
          : proposal,
      ),
    };
  }
  if (approval.leadId) {
    next = updateLeadInDb(next, approval.leadId, (lead) => ({
      ...lead,
      notes: [
        {
          id: randomId("n_"),
          createdAt: new Date().toISOString(),
          author: user.name,
          body:
            decision === "approved"
              ? "Outreach draft approved for manual sending. No message has been sent automatically."
              : `Outreach draft rejected. ${note || "A revised approach is required."}`,
          kind: "outreach",
        },
        ...lead.notes,
      ],
    }));
  }
  next = addAudit(next, user.name, `approval.${decision}`, approval.title, note || undefined);
  commit(addActivity(next, user.name, `${decision === "approved" ? "Approved" : "Rejected"} an AI-assisted draft`, approval.title, "ai"));
}

export function updateProposalStatus(proposalId: string, status: Proposal["status"]) {
  const user = requirePermission("proposals:write");
  const proposal = db.proposals.find((p) => p.id === proposalId);
  if (!proposal) throw new Error("Proposal not found.");
  if (status === "sent" && proposal.status !== "approved" && proposal.status !== "sent") {
    throw new Error("Human approval is required before a proposal can be sent.");
  }
  if (status === "accepted" && !can(user.role, "finance:write")) {
    throw new Error("Only an owner can record an accepted commercial agreement.");
  }
  const next = addAudit(
    { ...db, proposals: db.proposals.map((p) => (p.id === proposalId ? { ...p, status } : p)) },
    user.name,
    "proposal.status_changed",
    proposal.ref,
    `${proposal.status} → ${status}`,
  );
  commit(addActivity(next, user.name, `Proposal marked ${status}`, proposal.ref, "proposal"));
}

export function convertLeadToClient(leadId: string) {
  const user = requirePermission("clients:write");
  const lead = db.leads.find((item) => item.id === leadId);
  if (!lead) throw new Error("Lead not found.");
  const existing = db.clients.find((client) => client.name.toLowerCase() === lead.contact.company.toLowerCase());
  if (existing) throw new Error("A client with this company name already exists.");
  const client = {
    id: randomId("cl_"),
    name: lead.contact.company || lead.contact.name,
    industry: lead.business.industry,
    country: lead.contact.country,
    contactName: lead.contact.name,
    contactEmail: lead.contact.email,
    status: "onboarding" as const,
    since: new Date().toISOString().slice(0, 10),
    arr: 0,
    currency: lead.budget.currency,
    health: 70,
  };
  let next: Database = { ...db, clients: [client, ...db.clients] };
  next = updateLeadInDb(next, leadId, (item) => ({ ...item, status: "won" }));
  next = addAudit(next, user.name, "lead.converted_to_client", client.name, `Lead ${lead.ref}`);
  commit(addActivity(next, user.name, "Converted a lead to a client", client.name, "lead"));
  return client;
}

// ---------------------------------------------------------------------------
// Delivery operations
// ---------------------------------------------------------------------------

export function addTask(task: Omit<Task, "id">) {
  const user = requirePermission("projects:write");
  const next = addAudit({ ...db, tasks: [{ ...task, id: randomId("t_") }, ...db.tasks] }, user.name, "task.created", task.title);
  commit(next);
}

export function updateTaskStatus(taskId: string, status: Task["status"]) {
  const user = requirePermission("projects:write");
  const next = addAudit(
    { ...db, tasks: db.tasks.map((task) => (task.id === taskId ? { ...task, status } : task)) },
    user.name,
    "task.status_changed",
    taskId,
    status,
  );
  commit(next);
}

export function addProjectUpdate(projectId: string, message: string) {
  const user = requirePermission("projects:write");
  const project = db.projects.find((p) => p.id === projectId);
  if (!project) throw new Error("Project not found.");
  const next = addAudit(
    { ...db, activity: [{ id: randomId("ac_"), at: new Date().toISOString(), actor: user.name, action: message, target: project.name, kind: "project" as const }, ...db.activity] },
    user.name,
    "project.update_added",
    project.name,
    message,
  );
  commit(next);
}

export function updateSupportStatus(requestId: string, status: Database["supportRequests"][number]["status"]) {
  const user = requirePermission("projects:write");
  const next = addAudit(
    { ...db, supportRequests: db.supportRequests.map((request) => (request.id === requestId ? { ...request, status } : request)) },
    user.name,
    "support.status_changed",
    requestId,
    status,
  );
  commit(next);
}

export function toggleProjectMilestone(projectId: string, index: number) {
  const user = requirePermission("projects:write");
  const project = db.projects.find((item) => item.id === projectId);
  if (!project) throw new Error("Project not found.");
  const next = addAudit(
    {
      ...db,
      projects: db.projects.map((item) =>
        item.id === projectId
          ? {
              ...item,
              milestones: item.milestones.map((milestone, i) => (i === index ? { ...milestone, done: !milestone.done } : milestone)),
              progress: Math.round((item.milestones.filter((milestone, i) => (i === index ? !milestone.done : milestone.done)).length / item.milestones.length) * 100),
            }
          : item,
      ),
    },
    user.name,
    "project.milestone_updated",
    project.name,
    project.milestones[index]?.title,
  );
  commit(next);
}

export function updateProjectStatus(projectId: string, status: Database["projects"][number]["status"]) {
  const user = requirePermission("projects:write");
  const project = db.projects.find((item) => item.id === projectId);
  if (!project) throw new Error("Project not found.");
  const next = addAudit(
    { ...db, projects: db.projects.map((item) => (item.id === projectId ? { ...item, status } : item)) },
    user.name,
    "project.status_changed",
    project.name,
    `${project.status} → ${status}`,
  );
  commit(addActivity(next, user.name, "Updated project status", project.name, "project"));
}

export function updateInvoiceStatus(invoiceId: string, status: Database["invoices"][number]["status"]) {
  const user = requirePermission("finance:write");
  const invoice = db.invoices.find((item) => item.id === invoiceId);
  if (!invoice) throw new Error("Invoice not found.");
  const next = addAudit(
    { ...db, invoices: db.invoices.map((item) => (item.id === invoiceId ? { ...item, status } : item)) },
    user.name,
    "finance.invoice_status_changed",
    invoice.ref,
    `${invoice.status} → ${status}`,
  );
  commit(addActivity(next, user.name, "Updated an invoice", invoice.ref, "finance"));
}

export function addCampaign(campaign: Omit<Database["campaigns"][number], "id">) {
  const user = requirePermission("settings:manage");
  const next = addAudit(
    { ...db, campaigns: [{ ...campaign, id: randomId("cp_") }, ...db.campaigns] },
    user.name,
    "campaign.created",
    campaign.name,
    `${campaign.channel}; budget ${campaign.budget}`,
  );
  commit(addActivity(next, user.name, "Created a marketing campaign", campaign.name, "system"));
}

export function updateCampaignStatus(campaignId: string, status: Database["campaigns"][number]["status"]) {
  const user = requirePermission("settings:manage");
  commit(
    addAudit(
      { ...db, campaigns: db.campaigns.map((campaign) => (campaign.id === campaignId ? { ...campaign, status } : campaign)) },
      user.name,
      "campaign.status_changed",
      campaignId,
      status,
    ),
  );
}

// ---------------------------------------------------------------------------
// Settings, team, agents
// ---------------------------------------------------------------------------

export function updateSettings(patch: Partial<AppSettings>) {
  const user = requirePermission("settings:manage");
  const next = addAudit({ ...db, settings: { ...db.settings, ...patch } }, user.name, "settings.updated", "Application settings", Object.keys(patch).join(", "));
  commit(next);
}

export function updateAgent(id: string, patch: Partial<Database["agents"][number]>) {
  const user = requirePermission("settings:manage");
  const next = addAudit(
    { ...db, agents: db.agents.map((agent) => (agent.id === id ? { ...agent, ...patch } : agent)) },
    user.name,
    "agent.updated",
    id,
    JSON.stringify(patch),
  );
  commit(next);
}

export function inviteTeamMember(member: { name: string; email: string; roleLabel: string; accessRole: Role; focus: string }) {
  const user = requirePermission("team:manage");
  const next = addAudit(
    {
      ...db,
      team: [
        { ...member, id: randomId("u_"), status: "invited" as const },
        ...db.team,
      ],
    },
    user.name,
    "team.invited",
    member.email,
    `Role: ${member.accessRole}`,
  );
  commit(addActivity(next, user.name, "Invited a team member", member.email, "system"));
  return { ok: true as const, note: "Invitation recorded. Email delivery requires a configured provider." };
}

export function setUserStatus(userId: string, status: AdminUser["status"]) {
  const user = requirePermission("team:manage");
  if (userId === user.id) throw new Error("You cannot suspend your own account.");
  commit(
    addAudit(
      { ...db, users: db.users.map((u) => (u.id === userId ? { ...u, status } : u)) },
      user.name,
      "team.user_status_changed",
      userId,
      status,
    ),
  );
}

export function resetDemoData() {
  requirePermission("settings:manage");
  const fresh = createSeedDatabase();
  commit(fresh);
  localStorage.removeItem(SUBMISSIONS_KEY);
  notifyAuth();
}

export function exportDatabase() {
  requirePermission("settings:manage");
  return JSON.stringify(db, null, 2);
}

export function nextLeadStatuses(): { value: LeadStatus; label: string }[] {
  return [
    { value: "new", label: "New" },
    { value: "contacted", label: "Contacted" },
    { value: "qualified", label: "Qualified" },
    { value: "proposal", label: "Proposal" },
    { value: "won", label: "Won" },
    { value: "lost", label: "Lost" },
  ];
}

export function getOwnerOptions(): string[] {
  return ["Unassigned", ...db.team.filter((member) => member.status === "active").map((member) => member.name)];
}

export function leadAge(lead: Lead) {
  return formatDate(lead.createdAt);
}
