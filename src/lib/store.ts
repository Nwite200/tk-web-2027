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
  SupportRequest,
  KnowledgeEntry,
  ConciergeConversation,
  ConciergeFacts,
  ConciergeHandover,
  ConciergeMessage,
  ConciergeConfig,
  ConciergeAction,
  HandoverDepartment,
} from "./types";
import { createSeedDatabase } from "./seed";
import { scoreEnquiry, BUDGET_RANGES, SERVICE_REQUIREMENTS } from "./scoring";
import { duplicateKey, validateAssessment } from "./validation";
import { generateTotpSecret, hashPassword, randomHex, totpUri, verifyTotp } from "./crypto";
import { formatPrice } from "../data/pricing";
import { formatDate, leadRef, randomId, safeParse } from "./utils";
import { INDUSTRIES } from "../data/industries";
import { conciergeGreetingForPage, suggestedQuestionsForPage, summarizeConversation } from "./concierge/engine";

const DB_KEY = "tk.db.v3";
const SESSION_KEY = "tk.session.v1";
const PENDING_KEY = "tk.auth.pending.v1";
const SUBMISSIONS_KEY = "tk.submissions.v1";

export const PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    "leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write",
    "proposals:read", "proposals:write", "finance:read", "finance:write", "team:manage",
    "settings:manage", "ai:run", "ai:approve", "concierge:manage", "analytics:read",
  ],
  admin: [
    "leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write",
    "proposals:read", "proposals:write", "finance:read", "ai:run", "ai:approve", "concierge:manage", "analytics:read",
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
  if (stored && Array.isArray(stored.leads) && Array.isArray(stored.users)) {
    const seed = createSeedDatabase();
    const migrated: Database = {
      ...seed,
      ...stored,
      version: 2,
      knowledge: Array.isArray(stored.knowledge) && stored.knowledge.length ? stored.knowledge : seed.knowledge,
      knowledgeHistory: Array.isArray(stored.knowledgeHistory) ? stored.knowledgeHistory : seed.knowledgeHistory,
      conversations: Array.isArray(stored.conversations) ? stored.conversations : seed.conversations,
      handovers: Array.isArray(stored.handovers) ? stored.handovers : seed.handovers,
      concierge: { ...seed.concierge, ...(stored.concierge ?? {}) },
    };
    if (stored.version !== 2 || !stored.knowledge || !stored.concierge || !Array.isArray(stored.knowledgeHistory)) {
      localStorage.setItem(DB_KEY, JSON.stringify(migrated));
    }
    return migrated;
  }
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

function startAdminSession(user: AdminUser, action = "auth.login", meta = "") {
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
    action,
    "Admin console",
    meta || `${user.role} session; MFA ${user.mfaEnabled ? "verified" : "not enrolled"}`,
  );
  commit(addActivity(next, user.name, "Signed in to the admin console", "Lagos, NG", "auth"));
  notifyAuth();
}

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

  startAdminSession(user);
  return { ok: true };
}

/**
 * Local demo access. This deliberately does not use a committed password.
 * It must be removed when the production server-backed auth adapter is enabled.
 */
export async function signInDemo(role: "owner" | "admin" | "analyst", code?: string): Promise<LoginResult> {
  const localHost = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (!import.meta.env.DEV && !localHost) {
    return { ok: false, error: "Demo access is only available in the local development environment." };
  }
  const user = db.users.find((candidate) => candidate.role === role && candidate.status === "active");
  if (!user) return { ok: false, error: "Demo access is not configured for that role." };

  if (user.mfaEnabled) {
    if (!code) {
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ email: user.email, expiresAt: Date.now() + 5 * 60_000 }));
      return { ok: false, mfaRequired: true, email: user.email };
    }
    const valid = user.mfaSecret ? await verifyTotp(user.mfaSecret, code) : false;
    if (!valid) return { ok: false, error: "That verification code is not valid. Try the current code from your authenticator." };
  }

  startAdminSession(user, "auth.demo_login", `Local demo access · ${user.role}; MFA ${user.mfaEnabled ? "verified" : "not enrolled"}`);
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

// ---------------------------------------------------------------------------
// TK AI Concierge
// ---------------------------------------------------------------------------

export interface ConciergeLeadInput {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  company: string;
  country: string;
  industry: string;
  budget: string;
  currency: "NGN" | "USD" | "GBP";
  timeline: string;
  meetingPreference: string;
  preferredTime: string;
  notes: string;
  consent: boolean;
}

export interface ConciergeHandoverInput {
  reason: string;
  urgency: "low" | "normal" | "urgent";
  department: HandoverDepartment;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  consent: boolean;
}

export interface ConciergeSupportInput {
  name: string;
  email: string;
  company: string;
  ticketRef: string;
  subject: string;
  description: string;
  priority: "low" | "medium" | "high" | "critical";
  consent: boolean;
}

const CONCIERGE_SERVICE_MAP: Record<string, string> = {
  "website-engineering": "website",
  "mobile-applications": "mobile",
  "custom-software": "custom",
  "enterprise-systems": "custom",
  "ai-automation": "ai",
  "cloud-engineering": "cloud",
  "technology-consultancy": "consultancy",
  "training-advisory": "training",
  "enterprise-integration": "custom",
  "managed-services": "not-sure",
};

function conciergeGreeting(conversationId: string, page: string, knowledge: KnowledgeEntry[], config: ConciergeConfig): ConciergeMessage {
  const pageGreeting = conciergeGreetingForPage(page, knowledge);
  const isDefault = pageGreeting.startsWith("Welcome to TK Software Solutions. I am TK AI Concierge");
  return {
    id: randomId("cm_"),
    role: "assistant",
    content: `${isDefault ? config.greeting : pageGreeting}\n\nI am an AI assistant. I answer from TK's approved knowledge base. If I cannot verify something, I will say so and offer a human handover.`,
    at: new Date().toISOString(),
    suggestions: suggestedQuestionsForPage(page),
    intent: "greeting",
  };
}

export function getConciergeConfig(): ConciergeConfig {
  return db.concierge;
}

export function ensureConciergeConversation(sessionId: string, visitorRef: string, page: string): ConciergeConversation {
  const existing = db.conversations
    .filter((conversation) => conversation.sessionId === sessionId && conversation.status !== "closed")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
  if (existing) {
    if (existing.page !== page) {
      const next = { ...db, conversations: db.conversations.map((item) => (item.id === existing.id ? { ...item, page } : item)) };
      commit(next);
      return next.conversations.find((item) => item.id === existing.id)!;
    }
    return existing;
  }
  const id = randomId("cc_");
  const now = new Date().toISOString();
  const greeting = conciergeGreeting(id, page, db.knowledge, db.concierge);
  const conversation: ConciergeConversation = {
    id,
    sessionId,
    visitorRef,
    startedAt: now,
    updatedAt: now,
    page,
    status: "active",
    messages: [greeting],
    facts: { page },
    feedback: null,
    unanswered: false,
    provider: "grounded-local",
  };
  const retentionCutoff = Date.now() - db.concierge.retentionDays * 86_400_000;
  const retained = db.conversations.filter((item) => new Date(item.updatedAt).getTime() >= retentionCutoff || item.leadId || item.handoverId || item.supportRequestId);
  commit({ ...db, conversations: [conversation, ...retained].slice(0, 500) });
  return conversation;
}

export function resetConciergeConversation(conversationId: string): ConciergeConversation | null {
  const conversation = db.conversations.find((item) => item.id === conversationId);
  if (!conversation) return null;
  const now = new Date().toISOString();
  const fresh: ConciergeConversation = {
    ...conversation,
    id: randomId("cc_"),
    startedAt: now,
    updatedAt: now,
    status: "active",
    messages: [],
    facts: { page: conversation.page },
    leadId: undefined,
    handoverId: undefined,
    supportRequestId: undefined,
    summary: undefined,
    score: undefined,
    classification: undefined,
    feedback: null,
    reviewed: false,
    unanswered: false,
  };
  fresh.messages = [conciergeGreeting(fresh.id, fresh.page, db.knowledge, db.concierge)];
  commit({
    ...db,
    conversations: [
      fresh,
      ...db.conversations.map((item) => (item.id === conversationId ? { ...item, status: "closed" as const, updatedAt: now } : item)),
    ],
  });
  return fresh;
}

export function findConciergeConversation(id: string): ConciergeConversation | undefined {
  return db.conversations.find((item) => item.id === id);
}

export function appendConciergeMessage(conversationId: string, message: Omit<ConciergeMessage, "id" | "at">): ConciergeMessage | null {
  const conversation = db.conversations.find((item) => item.id === conversationId);
  if (!conversation) return null;
  const entry: ConciergeMessage = {
    ...message,
    content: message.content.slice(0, 4000),
    id: randomId("cm_"),
    at: new Date().toISOString(),
  };
  const messages = [...conversation.messages, entry].slice(-Math.max(10, db.concierge.maxMessagesPerConversation));
  const next = {
    ...db,
    conversations: db.conversations.map((item) =>
      item.id === conversationId
        ? {
            ...item,
            messages,
            updatedAt: entry.at,
            unanswered: item.unanswered || Boolean(entry.lowConfidence),
          }
        : item,
    ),
  };
  commit(next);
  return entry;
}

export function updateConciergeFacts(conversationId: string, patch: Partial<ConciergeFacts>) {
  commit({
    ...db,
    conversations: db.conversations.map((item) =>
      item.id === conversationId ? { ...item, facts: { ...item.facts, ...patch }, updatedAt: new Date().toISOString() } : item,
    ),
  });
}

export function setConciergeFeedback(conversationId: string, feedback: "helpful" | "not-helpful") {
  commit({
    ...db,
    conversations: db.conversations.map((item) => (item.id === conversationId ? { ...item, feedback } : item)),
  });
}

function createTaskForConcierge(lead: Lead, handover?: ConciergeHandover) {
  const title = handover
    ? `Concierge handover: ${handover.name} (${handover.department})`
    : `Review AI Concierge lead: ${lead.contact.company || lead.contact.name}`;
  const task: Task = {
    id: randomId("t_"),
    title,
    assignee: handover?.assignedTo ?? "Unassigned",
    priority: handover?.urgency === "urgent" || lead.score >= 78 ? "high" : lead.score >= 60 ? "medium" : "low",
    status: "todo",
    due: new Date(Date.now() + (handover?.urgency === "urgent" ? 2 : 24) * 3_600_000).toISOString(),
  };
  return task;
}

export function captureConciergeLead(
  conversationId: string,
  input: ConciergeLeadInput,
): { ok: boolean; error?: string; lead?: Lead; reference?: string; duplicate?: boolean } {
  if (!input.name.trim() || !input.email.trim() || !input.company.trim() || !input.consent) {
    return { ok: false, error: "Name, email, company and consent are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email.trim())) return { ok: false, error: "Enter a valid email address." };
  const conversation = db.conversations.find((item) => item.id === conversationId);
  if (!conversation) return { ok: false, error: "Conversation not found." };
  const existingByConversation = conversation.leadId ? db.leads.find((lead) => lead.id === conversation.leadId) : undefined;
  if (existingByConversation) {
    return { ok: true, lead: existingByConversation, reference: existingByConversation.ref, duplicate: true };
  }

  const email = input.email.trim().toLowerCase();
  const existing = db.leads.find((lead) => lead.contact.email.toLowerCase() === email)
    ?? db.leads.find((lead) => lead.contact.company.trim().toLowerCase() === input.company.trim().toLowerCase() && new Date(lead.createdAt).getTime() > Date.now() - 180 * 86_400_000);
  const services = (conversation.facts.services ?? []).map((service) => CONCIERGE_SERVICE_MAP[service] ?? service).filter((service) => service in SERVICE_REQUIREMENTS);
  if (services.length === 0) services.push("not-sure");
  const industrySlug = input.industry || conversation.facts.industry || "";
  const industryName = INDUSTRIES.find((industry) => industry.slug === industrySlug)?.name ?? (industrySlug || "Other");
  const challenge = input.notes.trim() || conversation.facts.challenge || summarizeConversation(conversation);
  const currency = ["NGN", "USD", "GBP"].includes(input.currency) ? input.currency : "NGN";
  const budgetRange = BUDGET_RANGES[currency].some((range) => range.value === input.budget) ? input.budget : "not-sure";
  const assessmentInput: AssessmentInput = {
    contact: {
      name: input.name.trim(),
      email,
      phone: input.phone.trim() || input.whatsapp.trim() || "Not provided",
      company: input.company.trim(),
      country: input.country || "Not specified",
      website: "",
    },
    business: {
      industry: industryName,
      size: "Not specified",
      stage: "Not specified",
      systems: conversation.facts.currentSystems ?? "To be clarified during discovery",
    },
    services,
    challenge: {
      problem: challenge.slice(0, 1800),
      currentProcess: conversation.facts.currentSystems ?? "Captured through an AI Concierge conversation; to be confirmed.",
      notWorking: (conversation.facts.challenge ?? challenge).slice(0, 1800),
      success: "To be clarified during discovery.",
    },
    budget: {
      range: budgetRange,
      currency,
      start: input.timeline || "Not sure yet",
      delivery: "Flexible / to be agreed",
    },
    meeting: {
      preference: ["WhatsApp", "Phone call", "Video meeting", "Email"].includes(input.meetingPreference) ? (input.meetingPreference as AssessmentInput["meeting"]["preference"]) : "Email",
      notes: [input.preferredTime ? `Preferred time: ${input.preferredTime} (${Intl.DateTimeFormat().resolvedOptions().timeZone})` : "", input.whatsapp ? `WhatsApp: ${input.whatsapp}` : ""].filter(Boolean).join(" | "),
    },
    consent: true,
    source: "TK AI Concierge",
  };
  const enrichedFacts: ConciergeFacts = {
    ...conversation.facts,
    name: input.name,
    email,
    company: input.company,
    country: input.country,
    industry: industryName,
    budget: budgetRange,
    timeline: input.timeline,
    meetingPreference: input.meetingPreference,
    preferredTime: input.preferredTime,
  };
  const summaryText = `${input.company} enquiry via TK AI Concierge. ${summarizeConversation({ ...conversation, facts: enrichedFacts })}`;
  const assessment = scoreEnquiry(assessmentInput);
  let lead: Lead;
  if (existing) {
    lead = existing;
    const note: LeadNote = {
      id: randomId("n_"),
      createdAt: new Date().toISOString(),
      author: "TK AI Concierge",
      body: `New AI Concierge conversation (${conversation.id}). ${summaryText}`,
      kind: "ai",
    };
    const next = updateLeadInDb(db, existing.id, (item) => ({
      ...item,
      notes: [note, ...item.notes],
      tags: Array.from(new Set([...item.tags, "AI Concierge"])),
      followUpAt: item.followUpAt ?? new Date(Date.now() + 86_400_000).toISOString(),
    }));
    const withConversation = {
      ...next,
      conversations: next.conversations.map((item) =>
        item.id === conversationId
          ? { ...item, leadId: existing.id, status: "lead-captured" as const, summary: summaryText, facts: enrichedFacts, updatedAt: new Date().toISOString() }
          : item,
      ),
    };
    commit(addAudit(withConversation, "TK AI Concierge", "concierge.lead_matched", existing.ref, conversation.id));
    return { ok: true, lead: existing, reference: existing.ref, duplicate: true };
  }

  lead = {
    id: randomId("ld_"),
    ref: leadRef(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    contact: assessmentInput.contact,
    business: assessmentInput.business,
    services: assessmentInput.services,
    challenge: assessmentInput.challenge,
    budget: assessmentInput.budget,
    meeting: assessmentInput.meeting,
    status: "new",
    owner: "Unassigned",
    source: "TK AI Concierge",
    score: assessment.score,
    classification: assessment.classification,
    assessment,
    tags: ["AI Concierge", industryName, ...assessmentInput.services],
    notes: [
      {
        id: randomId("n_"),
        createdAt: new Date().toISOString(),
        author: "TK AI Concierge",
        body: `Conversation ${conversation.id}. ${summaryText}`,
        kind: "ai",
      },
    ],
    consent: true,
    followUpAt: new Date(Date.now() + 86_400_000).toISOString(),
  };
  let next: Database = { ...db, leads: [lead, ...db.leads] };
  next = {
    ...next,
    conversations: next.conversations.map((item) =>
      item.id === conversationId
        ? {
            ...item,
            leadId: lead.id,
            status: "lead-captured" as const,
            summary: summaryText,
            score: assessment.score,
            classification: assessment.classification,
            facts: enrichedFacts,
            updatedAt: new Date().toISOString(),
          }
        : item,
    ),
    tasks: [createTaskForConcierge(lead), ...next.tasks],
  };
  next = addActivity(next, "TK AI Concierge", "Captured a lead through the website concierge", lead.contact.company, "lead");
  next = addAudit(next, "TK AI Concierge", "concierge.lead_captured", lead.ref, `${assessment.score}/100 · ${assessment.classification}`);
  commit(next);
  return { ok: true, lead, reference: lead.ref };
}

export function captureConciergeHandover(
  conversationId: string,
  input: ConciergeHandoverInput,
): { ok: boolean; error?: string; handover?: ConciergeHandover } {
  if (!input.name.trim() || !input.email.trim() || !input.reason.trim() || !input.consent) {
    return { ok: false, error: "Name, email, reason and consent are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email.trim())) return { ok: false, error: "Enter a valid email address." };
  const conversation = db.conversations.find((item) => item.id === conversationId);
  if (!conversation) return { ok: false, error: "Conversation not found." };
  const existingHandover = db.handovers.find((item) => item.conversationId === conversationId && item.status !== "resolved");
  if (existingHandover) return { ok: true, handover: existingHandover };
  const summary = `${input.reason}. ${input.notes} ${summarizeConversation(conversation)}`.trim();
  const handover: ConciergeHandover = {
    id: randomId("ch_"),
    conversationId,
    createdAt: new Date().toISOString(),
    reason: input.reason,
    urgency: input.urgency,
    department: input.department,
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    summary,
    status: "pending",
  };
  let next: Database = { ...db, handovers: [handover, ...db.handovers] };
  let lead: Lead | undefined;
  if (["sales", "general", "partnership"].includes(input.department)) {
    const leadResult = captureConciergeLead(conversationId, {
      name: input.name,
      email: input.email,
      phone: input.phone,
      whatsapp: "",
      company: input.company || conversation.facts.company || "Unspecified organisation",
      country: conversation.facts.country ?? "Not specified",
      industry: conversation.facts.industry ?? "",
      budget: conversation.facts.budget ?? "not-sure",
      currency: "NGN",
      timeline: conversation.facts.timeline ?? "Not sure yet",
      meetingPreference: input.department === "partnership" ? "Email" : "Video meeting",
      preferredTime: "",
      notes: input.notes || input.reason,
      consent: input.consent,
    });
    if (leadResult.ok) lead = leadResult.lead;
    // captureConciergeLead has just persisted; reload the current snapshot before applying handover.
    next = db;
    next = { ...next, handovers: [handover, ...next.handovers] };
  }
  next = {
    ...next,
    conversations: next.conversations.map((item) =>
      item.id === conversationId
        ? {
            ...item,
            handoverId: handover.id,
            status: "handover" as const,
            facts: {
              ...item.facts,
              name: input.name,
              email: input.email,
              phone: input.phone,
              company: input.company || item.facts.company,
            },
            summary: summary.slice(0, 1800),
            updatedAt: new Date().toISOString(),
          }
        : item,
    ),
    tasks: [
      ...(lead ? [createTaskForConcierge(lead, handover)] : []),
      ...next.tasks,
    ],
  };
  next = addActivity(next, "TK AI Concierge", "Created a human handover", input.name, "lead");
  next = addAudit(next, "TK AI Concierge", "concierge.handover_created", handover.id, `${input.department} · ${input.urgency}`);
  commit(next);
  return { ok: true, handover };
}

export function captureConciergeSupport(
  conversationId: string,
  input: ConciergeSupportInput,
): { ok: boolean; error?: string; reference?: string } {
  if (!input.name.trim() || !input.email.trim() || !input.subject.trim() || !input.description.trim() || !input.consent) {
    return { ok: false, error: "Name, email, subject, description and consent are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email.trim())) return { ok: false, error: "Enter a valid email address." };
  const conversation = db.conversations.find((item) => item.id === conversationId);
  if (!conversation) return { ok: false, error: "Conversation not found." };
  const request: SupportRequest = {
    id: randomId("sr_"),
    clientId: "",
    subject: `${input.company || "Concierge visitor"} — ${input.subject}`.slice(0, 160),
    priority: input.priority,
    status: "open",
    createdAt: new Date().toISOString(),
    assignee: "Unassigned",
    sla: input.priority === "critical" ? "Respond within 2 hours" : input.priority === "high" ? "Respond within 4 hours" : "Respond within 1 business day",
  };
  const summary = `Support request via AI Concierge. ${input.ticketRef ? `Ticket reference: ${input.ticketRef}. ` : ""}${input.description}`;
  const handover: ConciergeHandover = {
    id: randomId("ch_"),
    conversationId,
    createdAt: new Date().toISOString(),
    reason: input.subject,
    urgency: input.priority === "critical" || input.priority === "high" ? "urgent" : "normal",
    department: "support",
    name: input.name,
    email: input.email.trim().toLowerCase(),
    phone: "",
    summary,
    status: "pending",
  };
  let next: Database = {
    ...db,
    supportRequests: [request, ...db.supportRequests],
    handovers: [handover, ...db.handovers],
    conversations: db.conversations.map((item) =>
      item.id === conversationId
        ? {
            ...item,
            status: "support" as const,
            supportRequestId: request.id,
            handoverId: handover.id,
            facts: { ...item.facts, name: input.name, email: input.email, company: input.company, existingClient: true },
            summary,
            updatedAt: new Date().toISOString(),
          }
        : item,
    ),
    tasks: [
      {
        id: randomId("t_"),
        title: `Concierge support: ${input.subject}`,
        assignee: "Unassigned",
        priority: input.priority === "critical" ? "high" : input.priority === "high" ? "high" : "medium",
        status: "todo",
        due: new Date(Date.now() + (input.priority === "critical" ? 2 : 24) * 3_600_000).toISOString(),
      },
      ...db.tasks,
    ],
  };
  next = addActivity(next, "TK AI Concierge", "Recorded an existing-client support request", input.company || input.name, "support");
  next = addAudit(next, "TK AI Concierge", "concierge.support_created", request.id, `${input.priority} priority; transcript ${conversationId}`);
  commit(next);
  return { ok: true, reference: request.id };
}

export function updateConciergeConfig(patch: Partial<ConciergeConfig>) {
  const user = requirePermission("concierge:manage");
  const next = addAudit(
    { ...db, concierge: { ...db.concierge, ...patch } },
    user.name,
    "concierge.config_updated",
    "TK AI Concierge",
    Object.keys(patch).join(", "),
  );
  commit(addActivity(next, user.name, "Updated AI Concierge configuration", "TK AI Concierge", "system"));
}

export function saveKnowledgeEntry(input: Omit<KnowledgeEntry, "id" | "version" | "updatedAt" | "updatedBy" | "source"> & { id?: string }): KnowledgeEntry {
  const user = requirePermission("concierge:manage");
  const existing = input.id ? db.knowledge.find((entry) => entry.id === input.id) : undefined;
  if (!input.title.trim() || !input.summary.trim() || !input.content.trim()) throw new Error("Title, summary and content are required.");
  const entry: KnowledgeEntry = existing
    ? {
        ...existing,
        ...input,
        id: existing.id,
        version: existing.version + 1,
        source: existing.source,
        updatedAt: new Date().toISOString(),
        updatedBy: user.name,
        keywords: input.keywords.map((keyword) => keyword.trim()).filter(Boolean),
      }
    : {
        ...input,
        id: randomId("kb_"),
        version: 1,
        source: "Admin knowledge base",
        updatedAt: new Date().toISOString(),
        updatedBy: user.name,
        keywords: input.keywords.map((keyword) => keyword.trim()).filter(Boolean),
      };
  const next = addAudit(
    {
      ...db,
      knowledge: existing ? db.knowledge.map((item) => (item.id === existing.id ? entry : item)) : [entry, ...db.knowledge],
      knowledgeHistory: existing
        ? [existing, ...db.knowledgeHistory].slice(0, 250)
        : db.knowledgeHistory,
    },
    user.name,
    existing ? "concierge.knowledge_updated" : "concierge.knowledge_created",
    entry.title,
    `Version ${entry.version}`,
  );
  commit(addActivity(next, user.name, existing ? "Updated AI Concierge knowledge" : "Added AI Concierge knowledge", entry.title, "system"));
  return entry;
}

export function setKnowledgeActive(id: string, active: boolean) {
  const user = requirePermission("concierge:manage");
  const entry = db.knowledge.find((item) => item.id === id);
  if (!entry) throw new Error("Knowledge entry not found.");
  const next = addAudit(
    { ...db, knowledge: db.knowledge.map((item) => (item.id === id ? { ...item, active, version: item.version + 1, updatedAt: new Date().toISOString(), updatedBy: user.name } : item)) },
    user.name,
    active ? "concierge.knowledge_published" : "concierge.knowledge_disabled",
    entry.title,
  );
  commit(next);
}

export function updateConciergeHandover(id: string, status: ConciergeHandover["status"], assignedTo?: string) {
  const user = requirePermission("leads:write");
  const handover = db.handovers.find((item) => item.id === id);
  if (!handover) throw new Error("Handover not found.");
  const next = addAudit(
    {
      ...db,
      handovers: db.handovers.map((item) =>
        item.id === id
          ? { ...item, status, assignedTo: assignedTo ?? item.assignedTo, resolvedAt: status === "resolved" ? new Date().toISOString() : undefined }
          : item,
      ),
      conversations: status === "resolved"
        ? db.conversations.map((item) => (item.id === handover.conversationId ? { ...item, status: "closed" as const } : item))
        : db.conversations,
    },
    user.name,
    "concierge.handover_updated",
    handover.email,
    status,
  );
  commit(addActivity(next, user.name, `Handover ${status.replace("-", " ")}`, handover.name, "lead"));
}

export function markConciergeConversationReviewed(id: string, reviewed = true) {
  const user = requirePermission("concierge:manage");
  commit(addAudit({ ...db, conversations: db.conversations.map((item) => (item.id === id ? { ...item, reviewed } : item)) }, user.name, "concierge.conversation_reviewed", id));
}

export function redactConciergeConversation(id: string) {
  const user = requirePermission("concierge:manage");
  const conversation = db.conversations.find((item) => item.id === id);
  if (!conversation) throw new Error("Conversation not found.");
  const next = addAudit(
    {
      ...db,
      conversations: db.conversations.map((item) =>
        item.id === id
          ? {
              ...item,
              messages: [],
              facts: {},
              summary: "Transcript and personal details removed under the configured retention policy.",
              status: "closed" as const,
            }
          : item,
      ),
    },
    user.name,
    "concierge.conversation_redacted",
    id,
  );
  commit(next);
}

export function setConciergeConversationStatus(id: string, status: ConciergeConversation["status"]) {
  const user = requirePermission("concierge:manage");
  const conversation = db.conversations.find((item) => item.id === id);
  if (!conversation) throw new Error("Conversation not found.");
  const next = addAudit(
    { ...db, conversations: db.conversations.map((item) => (item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item)) },
    user.name,
    "concierge.conversation_status_changed",
    id,
    status,
  );
  commit(next);
}

// Keep local demo tabs in sync, so an open Client Intelligence view reflects new
// Concierge conversations and lead submissions without a manual refresh.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== DB_KEY || !event.newValue) return;
    const next = safeParse<Database | null>(event.newValue, null);
    if (next && Array.isArray(next.leads)) {
      db = { ...db, ...next };
      notify();
    }
  });
}
