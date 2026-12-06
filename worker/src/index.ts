import type { AssessmentInput, Currency } from "../../src/lib/types";
import { scoreEnquiry, SERVICE_REQUIREMENTS, FX_TO_NGN } from "../../src/lib/scoring";
import { validateAssessment, isValidEmail } from "../../src/lib/validation";
import {
  audit,
  base32Encode,
  clean,
  clearSessionCookie,
  clientIp,
  constantTimeEqual,
  createSession,
  decryptSecret,
  destroySession,
  encryptSecret,
  fail,
  fromHex,
  generateTotpSecret,
  hashPassword,
  isSameOrigin,
  json,
  parseCookies,
  randomHex,
  rateLimit,
  readJson,
  requireUser,
  sessionCookie,
  sha256,
  verifyTotp,
  type AuthUser,
  type Env,
  type ExecutionContext,
  type MessageBatch,
  type NotificationMessage,
  type Queue,
} from "./lib/security";
import { generateLeadNarrative, aiConfigured } from "./lib/ai";
import { sendNotification } from "./lib/notify";

type Role = AuthUser["role"];
type Permission =
  | "leads:read" | "leads:write" | "clients:read" | "clients:write"
  | "projects:read" | "projects:write" | "proposals:read" | "proposals:write"
  | "finance:read" | "finance:write" | "team:manage" | "settings:manage"
  | "ai:run" | "ai:approve" | "analytics:read";

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: ["leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write", "proposals:read", "proposals:write", "finance:read", "finance:write", "team:manage", "settings:manage", "ai:run", "ai:approve", "analytics:read"],
  admin: ["leads:read", "leads:write", "clients:read", "clients:write", "projects:read", "projects:write", "proposals:read", "proposals:write", "finance:read", "ai:run", "ai:approve", "analytics:read"],
  analyst: ["leads:read", "leads:write", "clients:read", "projects:read", "proposals:read", "proposals:write", "ai:run", "analytics:read"],
  viewer: ["leads:read", "clients:read", "projects:read", "proposals:read", "finance:read", "analytics:read"],
};

function allowed(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

function secureResponse(response: Response): Response {
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("referrer-policy", "no-referrer");
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

function withCors(request: Request, env: Env, response: Response): Response {
  const origin = request.headers.get("origin");
  if (origin && origin === env.ALLOWED_ORIGIN) {
    response.headers.set("access-control-allow-origin", origin);
    response.headers.set("access-control-allow-credentials", "true");
    response.headers.set("vary", "Origin");
  }
  return secureResponse(response);
}

async function permissionUser(request: Request, env: Env, permission: Permission): Promise<AuthUser> {
  const user = await requireUser(request, env);
  if (!allowed(user.role, permission)) throw new Response("Forbidden", { status: 403 });
  return user;
}

function fieldErrors(errors: Record<string, string>) {
  return json({ ok: false, error: "Some required information is missing or invalid.", code: "validation_failed", fields: errors }, { status: 422 });
}

function sanitizeAssessment(raw: unknown): AssessmentInput | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, any>;
  const contact = value.contact ?? {};
  const business = value.business ?? {};
  const challenge = value.challenge ?? {};
  const budget = value.budget ?? {};
  const meeting = value.meeting ?? {};
  const services = Array.isArray(value.services) ? value.services.filter((item: unknown): item is string => typeof item === "string" && item.length < 40).slice(0, 10) : [];
  const currency: Currency = ["NGN", "USD", "GBP"].includes(budget.currency) ? budget.currency : "NGN";
  return {
    contact: {
      name: clean(contact.name, 120),
      email: clean(contact.email, 200).toLowerCase(),
      phone: clean(contact.phone, 40),
      company: clean(contact.company, 160),
      country: clean(contact.country, 80),
      website: clean(contact.website, 250),
    },
    business: {
      industry: clean(business.industry, 100),
      size: clean(business.size, 60),
      stage: clean(business.stage, 80),
      systems: clean(business.systems, 100),
    },
    services,
    challenge: {
      problem: clean(challenge.problem, 2000),
      currentProcess: clean(challenge.currentProcess, 2000),
      notWorking: clean(challenge.notWorking, 2000),
      success: clean(challenge.success, 2000),
    },
    budget: {
      range: clean(budget.range, 40),
      currency,
      start: clean(budget.start, 60),
      delivery: clean(budget.delivery, 80),
    },
    meeting: {
      preference: ["WhatsApp", "Phone call", "Video meeting", "Email"].includes(meeting.preference) ? meeting.preference : "Email",
      notes: clean(meeting.notes, 1500),
    },
    consent: Boolean(value.consent),
    source: "Website assessment",
  };
}

async function verifyTurnstile(env: Env, token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true; // Not configured. Rate limits and honeypots still apply.
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: ip });
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const result = (await response.json()) as { success?: boolean };
    return Boolean(result.success);
  } catch {
    return false;
  }
}

async function insertLead(env: Env, input: AssessmentInput, assessment: ReturnType<typeof scoreEnquiry>, source: string) {
  const id = randomHex(10);
  const reference = `TK-${new Date().getFullYear()}-${randomHex(3).toUpperCase()}`;
  const duplicateHash = await sha256(`${input.contact.email.toLowerCase()}::${input.challenge.problem.slice(0, 200).toLowerCase()}`);
  await env.DB.prepare(
    `INSERT INTO leads (
      id, reference, contact_name, contact_email, contact_phone, company, country, website,
      industry, business_size, business_stage, systems, services, problem, current_process, not_working,
      success_criteria, budget_range, budget_currency, start_timing, delivery_expectation,
      meeting_preference, meeting_notes, status, owner, source, score, classification,
      assessment_json, tags, consent, duplicate_hash, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'Unassigned', ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
  )
    .bind(
      id, reference, input.contact.name, input.contact.email, input.contact.phone, input.contact.company,
      input.contact.country, input.contact.website, input.business.industry, input.business.size,
      input.business.stage, input.business.systems, JSON.stringify(input.services), input.challenge.problem,
      input.challenge.currentProcess, input.challenge.notWorking, input.challenge.success,
      input.budget.range, input.budget.currency, input.budget.start, input.budget.delivery,
      input.meeting.preference, input.meeting.notes, source, assessment.score, assessment.classification,
      JSON.stringify(assessment), JSON.stringify([input.business.industry, ...input.services]),
      input.consent ? 1 : 0, duplicateHash,
    )
    .run();
  return { id, reference };
}

async function notifyNewLead(env: Env, ctx: ExecutionContext, message: NotificationMessage) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    // Configuration is explicit rather than simulated. Intake still succeeds.
    audit(env, ctx, "System", "notification.pending_configuration", message.reference, "Email provider not configured; no message sent.");
    return;
  }
  if (env.NOTIFICATIONS) {
    await env.NOTIFICATIONS.send(message);
    return;
  }
  ctx.waitUntil(sendNotification(env, message));
}

async function overview(env: Env) {
  const leads = await env.DB.prepare(
    "SELECT status, classification, score, budget_range, budget_currency, services FROM leads",
  ).all<{ status: string; classification: string; score: number; budget_range: string; budget_currency: Currency; services: string }>();
  const invoices = await env.DB.prepare("SELECT status, amount, currency FROM invoices").all<{ status: string; amount: number; currency: Currency }>();
  const projects = await env.DB.prepare("SELECT status FROM projects").all<{ status: string }>();
  const proposals = await env.DB.prepare("SELECT status FROM proposals").all<{ status: string }>();
  const clients = await env.DB.prepare("SELECT annual_revenue, currency FROM clients").all<{ annual_revenue: number; currency: Currency }>();

  const active = leads.results.filter((lead) => !["won", "lost"].includes(lead.status));
  const midpoint = (lead: { budget_range: string; budget_currency: Currency }) => {
    const ranges: Record<Currency, Record<string, number>> = {
      NGN: { "under-500k": 300_000, "500k-1.5m": 1_000_000, "1.5m-3m": 2_250_000, "3m-7.5m": 5_250_000, "7.5m-15m": 11_250_000, "15m-plus": 20_000_000 },
      USD: { "under-1k": 500 * 1550, "1k-3k": 2_000 * 1550, "3k-7k": 5_000 * 1550, "7k-15k": 11_000 * 1550, "15k-30k": 22_000 * 1550, "30k-plus": 40_000 * 1550 },
      GBP: { "under-750": 400 * 1950, "750-2.5k": 1_600 * 1950, "2.5k-6k": 4_200 * 1950, "6k-12k": 9_000 * 1950, "12k-25k": 18_000 * 1950, "25k-plus": 32_000 * 1950 },
    };
    return ranges[lead.budget_currency]?.[lead.budget_range] ?? 0;
  };

  return {
    totalEnquiries: leads.results.length,
    qualifiedLeads: leads.results.filter((lead) => ["qualified", "proposal"].includes(lead.status)).length,
    highPriority: active.filter((lead) => lead.classification === "Priority opportunity").length,
    pipeline: active.reduce((sum, lead) => sum + midpoint(lead), 0),
    revenueCollected: invoices.results.filter((invoice) => invoice.status === "paid").reduce((sum, invoice) => sum + invoice.amount * FX_TO_NGN[invoice.currency], 0),
    activeProjects: projects.results.filter((project) => !["live", "on-hold"].includes(project.status)).length,
    pendingProposals: proposals.results.filter((proposal) => ["draft", "pending-approval", "sent"].includes(proposal.status)).length,
    recurringRevenue: clients.results.reduce((sum, client) => sum + client.annual_revenue * FX_TO_NGN[client.currency], 0),
  };
}

async function handleLogin(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const ip = clientIp(request);
  const payload = await readJson<{ email?: string; password?: string; mfaCode?: string }>(request, 8_000);
  if (!payload) return fail(400, "Invalid JSON payload.");
  const email = clean(payload.email, 200).toLowerCase();
  const password = typeof payload.password === "string" ? payload.password.slice(0, 200) : "";
  if (!email || !password) return fail(422, "Email and password are required.");

  const ipLimit = await rateLimit(env, `login-ip:${ip}`, 30, 900);
  if (!ipLimit.ok) return json({ ok: false, error: "Too many sign-in attempts. Try again later." }, { status: 429, headers: { "retry-after": String(ipLimit.retryAfter) } });
  const limit = await rateLimit(env, `login:${ip}:${email}`, 8, 900);
  if (!limit.ok) return json({ ok: false, error: "Too many sign-in attempts. Try again later." }, { status: 429, headers: { "retry-after": String(limit.retryAfter) } });

  const user = await env.DB.prepare(
    "SELECT id, name, email, role, status, mfa_enabled, mfa_secret, password_hash, password_salt, password_iterations FROM users WHERE email = ? LIMIT 1",
  )
    .bind(email)
    .first<AuthUser & { password_hash: string; password_salt: string; password_iterations: number }>();
  if (!user || user.status !== "active") return fail(401, "The email or password is incorrect.");

  const candidate = await hashPassword(password, user.password_salt, Number(user.password_iterations ?? 210_000));
  if (!constantTimeEqual(candidate, user.password_hash)) return fail(401, "The email or password is incorrect.");

  if (user.mfa_enabled) {
    const code = clean(payload.mfaCode, 10);
    if (!code) return json({ ok: false, mfaRequired: true, error: "Enter your authenticator code." }, { status: 401 });
    if (!user.mfa_secret) return fail(500, "MFA is enabled but no secret is available. Contact the system owner.");
    let secret: string;
    try {
      secret = await decryptSecret(env, user.mfa_secret);
    } catch {
      return fail(500, "MFA could not be verified. Contact the system owner.");
    }
    if (!(await verifyTotp(secret, code))) return fail(401, "That verification code is not valid.");
  }

  const session = await createSession(env, user);
  audit(env, ctx, user.email, "auth.login", "Admin console", `Role ${user.role}`);
  return json(
    { ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role }, expiresAt: session.expiresAt },
    { status: 200, headers: { "set-cookie": sessionCookie(session.token, Number(env.SESSION_TTL_HOURS ?? "8") * 3600, env.ENVIRONMENT !== "development") } },
  );
}

async function handleMfaSetup(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const user = await requireUser(request, env);
  if (!env.MFA_ENCRYPTION_KEY) return fail(503, "MFA_ENCRYPTION_KEY is not configured on the server.");
  const secret = generateTotpSecret();
  const encrypted = await encryptSecret(env, secret);
  await env.DB.prepare("UPDATE users SET pending_mfa_secret = ? WHERE id = ?").bind(encrypted, user.id).run();
  audit(env, ctx, user.email, "auth.mfa_setup_started", user.email);
  return json({
    ok: true,
    secret,
    uri: `otpauth://totp/${encodeURIComponent("TK Software Solutions")}:${encodeURIComponent(user.email)}?secret=${secret}&issuer=${encodeURIComponent("TK Software Solutions")}&algorithm=SHA1&digits=6&period=30`,
  });
}

async function handleMfaVerify(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const user = await requireUser(request, env);
  const payload = await readJson<{ code?: string }>(request, 4_000);
  if (!payload) return fail(400, "Invalid payload.");
  const row = await env.DB.prepare("SELECT pending_mfa_secret FROM users WHERE id = ?").bind(user.id).first<{ pending_mfa_secret: string | null }>();
  if (!row?.pending_mfa_secret) return fail(409, "Start MFA setup first.");
  let secret: string;
  try {
    secret = await decryptSecret(env, row.pending_mfa_secret);
  } catch {
    return fail(500, "MFA setup data could not be read.");
  }
  if (!(await verifyTotp(secret, clean(payload.code, 10)))) return fail(422, "The verification code did not match.");
  await env.DB.prepare("UPDATE users SET mfa_enabled = 1, mfa_secret = pending_mfa_secret, pending_mfa_secret = NULL WHERE id = ?").bind(user.id).run();
  audit(env, ctx, user.email, "auth.mfa_enrolled", user.email);
  return json({ ok: true });
}

async function handleAssessment(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const ip = clientIp(request);
  const limit = await rateLimit(env, `assessment:${ip}`, 6, 3600);
  if (!limit.ok) return json({ ok: false, error: "Too many submissions. Please try again later." }, { status: 429, headers: { "retry-after": String(limit.retryAfter) } });

  const payload = await readJson<{ assessment?: unknown; honeypot?: string; startedAt?: number; turnstileToken?: string }>(request, 40_000);
  if (!payload) return fail(400, "Invalid JSON payload.");
  if (payload.honeypot) return fail(400, "Submission could not be verified.");
  if (!payload.startedAt || Date.now() - payload.startedAt < 3_500) return fail(400, "Please take a moment to complete the form.");
  if (!(await verifyTurnstile(env, clean(payload.turnstileToken, 200), ip))) return fail(403, "Spam verification failed.");

  const input = sanitizeAssessment(payload.assessment);
  if (!input) return fail(400, "Assessment payload is missing.");
  const errors = validateAssessment(input);
  if (Object.keys(errors).length > 0) return fieldErrors(errors);

  const duplicateHash = await sha256(`${input.contact.email.toLowerCase()}::${input.challenge.problem.slice(0, 200).toLowerCase()}`);
  const duplicate = await env.DB.prepare(
    "SELECT reference FROM leads WHERE duplicate_hash = ? AND created_at >= datetime('now', '-30 minutes') LIMIT 1",
  ).bind(duplicateHash).first<{ reference: string }>();
  if (duplicate) return json({ ok: false, error: "This assessment has already been submitted.", code: "duplicate", reference: duplicate.reference }, { status: 409 });

  const assessment = scoreEnquiry(input);
  const { reference } = await insertLead(env, input, assessment, "Website assessment");
  audit(env, ctx, "System", "assessment.created", reference, `Score ${assessment.score}; ${assessment.classification}`);

  const message: NotificationMessage = {
    type: "assessment.created", reference, name: input.contact.name, email: input.contact.email,
    company: input.contact.company, score: assessment.score, classification: assessment.classification,
  };
  ctx.waitUntil(notifyNewLead(env, ctx, message));
  if (aiConfigured(env)) {
    ctx.waitUntil(generateLeadNarrative(env, {
      reference,
      contact: input.contact,
      business: input.business,
      services: input.services,
      challenge: input.challenge,
      budget: input.budget,
      assessment,
    }).catch(() => undefined));
  }
  return json({ ok: true, reference }, { status: 201 });
}

async function handleContact(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const ip = clientIp(request);
  const limit = await rateLimit(env, `contact:${ip}`, 5, 3600);
  if (!limit.ok) return json({ ok: false, error: "Too many messages. Please try again later." }, { status: 429 });

  const payload = await readJson<{ name?: string; email?: string; company?: string; country?: string; topic?: string; message?: string; consent?: boolean; honeypot?: string }>(request, 20_000);
  if (!payload) return fail(400, "Invalid JSON payload.");
  if (payload.honeypot) return fail(400, "Submission could not be verified.");
  const name = clean(payload.name, 120);
  const email = clean(payload.email, 200).toLowerCase();
  const message = clean(payload.message, 4000);
  if (!name || !email || !message || !payload.consent) return fail(422, "Name, email, message and consent are required.");
  if (!isValidEmail(email) || message.length < 20) return fail(422, "Enter a valid email and a more detailed message.");

  const serviceMap: Record<string, string> = { Website: "website", "Mobile application": "mobile", "Custom software": "custom", "AI and automation": "ai", "Cloud engineering": "cloud", Consultancy: "consultancy", Training: "training" };
  const service = serviceMap[clean(payload.topic, 80)] ?? "not-sure";
  const input: AssessmentInput = {
    contact: { name, email, phone: "Not provided", company: clean(payload.company, 160), country: clean(payload.country, 80), website: "" },
    business: { industry: "Other", size: "Not specified", stage: "Not specified", systems: "Not specified" },
    services: [service],
    challenge: {
      problem: message,
      currentProcess: "Provided through the general contact form.",
      notWorking: "Provided through the general contact form.",
      success: "To be clarified during a discovery conversation.",
    },
    budget: { range: "not-sure", currency: "NGN", start: "Not sure yet", delivery: "Flexible / to be agreed" },
    meeting: { preference: "Email", notes: "" },
    consent: true,
    source: "Contact form",
  };
  const assessment = scoreEnquiry(input);
  const { reference } = await insertLead(env, input, assessment, "Contact form");
  audit(env, ctx, "System", "contact.created", reference, service);
  ctx.waitUntil(notifyNewLead(env, ctx, { type: "contact.created", reference, name, email, company: input.contact.company }));
  return json({ ok: true, reference }, { status: 201 });
}

async function handleAnalytics(request: Request, env: Env): Promise<Response> {
  const ip = clientIp(request);
  const limit = await rateLimit(env, `analytics:${ip}`, 120, 60);
  if (!limit.ok) return fail(429, "Analytics rate limit exceeded.");
  const payload = await readJson<{ session?: Record<string, unknown>; events?: Record<string, unknown>[] }>(request, 32_000);
  if (!payload) return fail(400, "Invalid analytics payload.");
  const session = payload.session ?? {};
  const sessionId = clean(session.id, 80);
  if (!/^s_[a-zA-Z0-9]+$/.test(sessionId)) return fail(422, "Invalid anonymous session identifier.");
  const allowedSession = {
    landing: clean(session.landingPage, 200),
    referrer: clean(session.referrer, 200),
    source: clean(session.source, 80),
    medium: clean(session.medium, 40),
    campaign: clean(session.campaign, 120),
    device: clean(session.device, 30),
    browser: clean(session.browser, 40),
    os: clean(session.os, 40),
    screen: clean(session.screen, 30),
    region: clean(session.region, 80),
  };
  await env.DB.prepare(
    `INSERT INTO analytics_sessions (id, landing_page, referrer, source, medium, campaign, device, browser, os, screen, region, started_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
     ON CONFLICT(id) DO UPDATE SET last_seen_at = datetime('now')`,
  ).bind(sessionId, allowedSession.landing, allowedSession.referrer, allowedSession.source, allowedSession.medium, allowedSession.campaign, allowedSession.device, allowedSession.browser, allowedSession.os, allowedSession.screen, allowedSession.region, clean(session.startedAt, 40) || null).run();

  const events = Array.isArray(payload.events) ? payload.events.slice(0, 25) : [];
  const statements = events
    .filter((event) => ["page_view", "cta_click", "assessment_start", "assessment_complete", "event"].includes(String(event.type)))
    .map((event) =>
      env.DB.prepare(
        "INSERT INTO analytics_events (id, session_id, type, name, path, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))",
      ).bind(randomHex(10), sessionId, clean(event.type, 40), clean(event.name, 120), clean(event.path, 200), event.meta ? JSON.stringify(event.meta).slice(0, 1000) : null),
    );
  if (statements.length) await env.DB.batch(statements);
  return json({ ok: true });
}

async function handleLeadsList(request: Request, env: Env): Promise<Response> {
  await permissionUser(request, env, "leads:read");
  const url = new URL(request.url);
  const status = clean(url.searchParams.get("status"), 40);
  const query = clean(url.searchParams.get("q"), 120);
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") ?? "50")));
  const clauses: string[] = [];
  const values: unknown[] = [];
  if (status && status !== "all") { clauses.push("status = ?"); values.push(status); }
  if (query) { clauses.push("(contact_name LIKE ? OR company LIKE ? OR contact_email LIKE ? OR reference LIKE ?)"); const like = `%${query}%`; values.push(like, like, like, like); }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const rows = await env.DB.prepare(`SELECT * FROM leads ${where} ORDER BY created_at DESC LIMIT ?`).bind(...values, limit).all<Record<string, unknown>>();
  return json({ ok: true, leads: rows.results });
}

async function handleLeadDetail(request: Request, env: Env, id: string): Promise<Response> {
  await permissionUser(request, env, "leads:read");
  const lead = await env.DB.prepare("SELECT * FROM leads WHERE id = ? OR reference = ? LIMIT 1").bind(id, id).first<Record<string, unknown>>();
  if (!lead) return fail(404, "Lead not found.");
  const notes = await env.DB.prepare("SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC").bind(lead.id).all<Record<string, unknown>>();
  return json({ ok: true, lead, notes: notes.results });
}

async function handleLeadUpdate(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "leads:write");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const payload = await readJson<{ status?: string; owner?: string; followUpAt?: string }>(request, 8_000);
  if (!payload) return fail(400, "Invalid payload.");
  const allowedStatuses = ["new", "contacted", "qualified", "proposal", "won", "lost"];
  const fields: string[] = [];
  const values: unknown[] = [];
  if (payload.status && allowedStatuses.includes(payload.status)) { fields.push("status = ?"); values.push(payload.status); }
  if (payload.owner) { fields.push("owner = ?"); values.push(clean(payload.owner, 120)); }
  if (payload.followUpAt) { fields.push("follow_up_at = ?"); values.push(clean(payload.followUpAt, 40)); }
  if (!fields.length) return fail(422, "No valid fields supplied.");
  values.push(id);
  await env.DB.prepare(`UPDATE leads SET ${fields.join(", ")}, updated_at = datetime('now') WHERE id = ?`).bind(...values).run();
  audit(env, ctx, user.email, "lead.updated", id, fields.join(", "));
  return json({ ok: true });
}

async function handleLeadNote(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "leads:write");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const payload = await readJson<{ body?: string; kind?: string }>(request, 8_000);
  const body = clean(payload?.body, 4000);
  if (!body) return fail(422, "Note body is required.");
  const lead = await env.DB.prepare("SELECT reference FROM leads WHERE id = ?").bind(id).first<{ reference: string }>();
  if (!lead) return fail(404, "Lead not found.");
  await env.DB.prepare("INSERT INTO lead_notes (id, lead_id, author, body, kind, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))")
    .bind(randomHex(10), id, user.name, body, ["note", "status", "ai", "outreach"].includes(payload?.kind ?? "") ? payload!.kind : "note").run();
  audit(env, ctx, user.email, "lead.note_added", lead.reference);
  return json({ ok: true }, { status: 201 });
}

async function handleProposalDraft(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "proposals:write");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const lead = await env.DB.prepare("SELECT * FROM leads WHERE id = ?").bind(id).first<Record<string, any>>();
  if (!lead) return fail(404, "Lead not found.");
  const services: string[] = JSON.parse(lead.services || "[]");
  const requirements = services.map((service) => SERVICE_REQUIREMENTS[service]?.minNgn ?? 250_000);
  const estimated = requirements.reduce((sum, value) => sum + value, 0);
  const amount = Math.round(estimated / 50_000) * 50_000;
  const reference = `TK-P-${new Date().getFullYear()}-${randomHex(2).toUpperCase()}`;
  await env.DB.prepare(
    `INSERT INTO proposals (id, reference, lead_id, title, amount, currency, status, scope_json, prepared_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'NGN', 'draft', ?, ?, datetime('now'), datetime('now'))`,
  ).bind(randomHex(10), reference, id, `${lead.company || lead.contact_name} — proposal`, amount, "Discovery; implementation; testing and handover; 30 days support", user.name).run();
  audit(env, ctx, user.email, "proposal.draft_created", reference, `Lead ${lead.reference}`);
  return json({ ok: true, reference, amount }, { status: 201 });
}

async function handleApprovalResolve(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "ai:approve");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const payload = await readJson<{ decision?: string; note?: string }>(request, 8_000);
  if (!payload || !["approved", "rejected"].includes(payload.decision ?? "")) return fail(422, "Decision must be approved or rejected.");
  const approval = await env.DB.prepare("SELECT * FROM approvals WHERE id = ?").bind(id).first<Record<string, any>>();
  if (!approval) return fail(404, "Approval not found.");
  if (approval.status !== "pending") return fail(409, "This approval has already been resolved.");
  await env.DB.batch([
    env.DB.prepare("UPDATE approvals SET status = ?, reviewed_by = ?, reviewed_at = datetime('now'), review_note = ? WHERE id = ?").bind(payload.decision, user.name, clean(payload.note, 2000), id),
    ...(payload.decision === "approved" && approval.proposal_id
      ? [env.DB.prepare("UPDATE proposals SET status = 'approved', approved_by = ?, approved_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").bind(user.name, approval.proposal_id)]
      : []),
  ]);
  audit(env, ctx, user.email, `approval.${payload.decision}`, approval.title, clean(payload.note, 500));
  return json({ ok: true });
}


async function handleProposalList(request: Request, env: Env): Promise<Response> {
  await permissionUser(request, env, "proposals:read");
  const rows = await env.DB.prepare("SELECT * FROM proposals ORDER BY created_at DESC LIMIT 100").all();
  return json({ ok: true, proposals: rows.results });
}

async function handleProposalSubmit(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "proposals:write");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const proposal = await env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first<Record<string, any>>();
  if (!proposal) return fail(404, "Proposal not found.");
  if (proposal.status !== "draft") return fail(409, "Only draft proposals can be submitted for approval.");
  await env.DB.batch([
    env.DB.prepare("UPDATE proposals SET status = 'pending-approval', updated_at = datetime('now') WHERE id = ?").bind(id),
    env.DB.prepare("INSERT INTO approvals (id, type, title, requested_by, detail, status, proposal_id, created_at) VALUES (?, 'proposal', ?, ?, ?, 'pending', ?, datetime('now'))")
      .bind(randomHex(10), `Approve proposal ${proposal.reference}`, user.name, `${proposal.title}. Amount ${proposal.amount} ${proposal.currency}. Human approval is required before sending.`, id),
  ]);
  audit(env, ctx, user.email, "proposal.submitted_for_approval", proposal.reference);
  return json({ ok: true });
}

async function handleProposalSend(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "proposals:write");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  const proposal = await env.DB.prepare("SELECT * FROM proposals WHERE id = ?").bind(id).first<Record<string, any>>();
  if (!proposal) return fail(404, "Proposal not found.");
  if (proposal.status !== "approved") return fail(409, "Human approval is required before a proposal can be marked as sent.");
  await env.DB.prepare("UPDATE proposals SET status = 'sent', updated_at = datetime('now') WHERE id = ?").bind(id).run();
  audit(env, ctx, user.email, "proposal.marked_sent", proposal.reference, "Email provider dispatch is manual.");
  return json({ ok: true });
}

async function handleAnalyticsSummary(request: Request, env: Env): Promise<Response> {
  await permissionUser(request, env, "analytics:read");
  const sessions = await env.DB.prepare("SELECT COUNT(*) AS count FROM analytics_sessions WHERE started_at >= datetime('now', '-30 days')").first<{ count: number }>();
  const pageviews = await env.DB.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE type = 'page_view' AND created_at >= datetime('now', '-30 days')").first<{ count: number }>();
  const cta = await env.DB.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE type = 'cta_click' AND created_at >= datetime('now', '-30 days')").first<{ count: number }>();
  const starts = await env.DB.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE type = 'assessment_start' AND created_at >= datetime('now', '-30 days')").first<{ count: number }>();
  const completes = await env.DB.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE type = 'assessment_complete' AND created_at >= datetime('now', '-30 days')").first<{ count: number }>();
  const topPages = await env.DB.prepare("SELECT path, COUNT(*) AS views FROM analytics_events WHERE type = 'page_view' AND created_at >= datetime('now', '-30 days') GROUP BY path ORDER BY views DESC LIMIT 10").all();
  const sources = await env.DB.prepare("SELECT source, COUNT(*) AS sessions FROM analytics_sessions WHERE started_at >= datetime('now', '-30 days') GROUP BY source ORDER BY sessions DESC").all();
  return json({
    ok: true,
    summary: {
      sessions: sessions?.count ?? 0,
      pageViews: pageviews?.count ?? 0,
      ctaClicks: cta?.count ?? 0,
      assessmentStarts: starts?.count ?? 0,
      assessmentCompletes: completes?.count ?? 0,
      topPages: topPages.results,
      sources: sources.results,
    },
  });
}

async function handleAiAssess(request: Request, env: Env, ctx: ExecutionContext, id: string): Promise<Response> {
  const user = await permissionUser(request, env, "ai:run");
  const lead = await env.DB.prepare("SELECT * FROM leads WHERE id = ?").bind(id).first<Record<string, any>>();
  if (!lead) return fail(404, "Lead not found.");
  const input: AssessmentInput = {
    contact: { name: lead.contact_name, email: lead.contact_email, phone: lead.contact_phone, company: lead.company, country: lead.country, website: lead.website ?? "" },
    business: { industry: lead.industry, size: lead.business_size, stage: lead.business_stage, systems: lead.systems },
    services: JSON.parse(lead.services || "[]"),
    challenge: { problem: lead.problem, currentProcess: lead.current_process, notWorking: lead.not_working, success: lead.success_criteria },
    budget: { range: lead.budget_range, currency: lead.budget_currency, start: lead.start_timing, delivery: lead.delivery_expectation },
    meeting: { preference: lead.meeting_preference, notes: lead.meeting_notes ?? "" },
    consent: Boolean(lead.consent),
    source: lead.source,
  };
  const assessment = scoreEnquiry(input);
  await env.DB.prepare("UPDATE leads SET score = ?, classification = ?, assessment_json = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(assessment.score, assessment.classification, JSON.stringify(assessment), id).run();
  let aiResult: { ok: boolean; reason?: string; narrative?: unknown } = { ok: false, reason: "AI provider is not configured." };
  if (aiConfigured(env)) {
    try {
      aiResult = await generateLeadNarrative(env, { reference: lead.reference, contact: input.contact, business: input.business, services: input.services, challenge: input.challenge, budget: input.budget, assessment });
    } catch {
      aiResult = { ok: false, reason: "Narrative generation failed." };
    }
  }
  audit(env, ctx, user.email, "ai.lead_assessment_ran", lead.reference, aiResult.ok ? "Rule engine + AI narrative" : "Rule engine only");
  return json({ ok: true, assessment, narrative: aiResult.ok ? aiResult.narrative : null, aiStatus: aiResult });
}

async function handleDocumentUpload(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const user = await permissionUser(request, env, "clients:write");
  if (!isSameOrigin(request, env)) return fail(403, "Origin not allowed.");
  if (!env.DOCS) return fail(503, "R2 document storage is not configured.");
  const form = await request.formData().catch(() => null);
  if (!form) return fail(400, "Expected multipart form data.");
  const file = form.get("file");
  const clientId = clean(form.get("clientId"), 80);
  if (!(file instanceof File)) return fail(422, "No file supplied.");
  if (file.size > 10 * 1024 * 1024) return fail(413, "Files must be 10MB or smaller.");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  const allowedTypes = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain", "text/csv", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]);
  const contentType = allowedTypes.has(file.type) ? file.type : "application/octet-stream";
  const key = `documents/${clientId || "unassigned"}/${randomHex(8)}-${safeName}`;
  await env.DOCS.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType },
    customMetadata: { uploadedBy: user.email, clientId: clientId || "unassigned" },
  });
  const id = randomHex(10);
  await env.DB.prepare("INSERT INTO documents (id, key, filename, content_type, size, client_id, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))")
    .bind(id, key, safeName, contentType, file.size, clientId || null, user.email).run();
  audit(env, ctx, user.email, "document.uploaded", safeName, key);
  return json({ ok: true, document: { id, filename: safeName, size: file.size } }, { status: 201 });
}

async function handleDocumentDownload(request: Request, env: Env, id: string): Promise<Response> {
  await permissionUser(request, env, "clients:read");
  if (!env.DOCS) return fail(503, "R2 document storage is not configured.");
  const document = await env.DB.prepare("SELECT key, filename, content_type FROM documents WHERE id = ?").bind(id).first<{ key: string; filename: string; content_type: string }>();
  if (!document) return fail(404, "Document not found.");
  const object = await env.DOCS.get(document.key);
  if (!object) return fail(404, "Stored document not found.");
  return secureResponse(new Response(object.body, {
    headers: {
      "content-type": object.httpMetadata?.contentType ?? document.content_type,
      "content-disposition": `attachment; filename="${document.filename.replace(/"/g, "")}"`,
      "cache-control": "private, no-store",
    },
  }));
}

async function router(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return withCors(request, env, new Response(null, { status: 204, headers: { "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "content-type,x-tk-client", "access-control-max-age": "86400" } }));
  }

  if (path === "/api/health" && method === "GET") {
    let db = false;
    try { await env.DB.prepare("SELECT 1").first(); db = true; } catch { db = false; }
    return json({ ok: db, service: "tk-client-intelligence-api", db, aiConfigured: aiConfigured(env), emailConfigured: Boolean(env.RESEND_API_KEY && env.NOTIFY_EMAIL) });
  }

  if (path === "/api/auth/login" && method === "POST") return handleLogin(request, env, ctx);
  if (path === "/api/auth/logout" && method === "POST") {
    await destroySession(request, env);
    return json({ ok: true }, { headers: { "set-cookie": clearSessionCookie() } });
  }
  if (path === "/api/auth/session" && method === "GET") {
    try {
      const user = await requireUser(request, env);
      return json({ ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role, mfaEnabled: Boolean(user.mfa_enabled) } });
    } catch {
      return fail(401, "Not authenticated.");
    }
  }
  if (path === "/api/auth/mfa/setup" && method === "POST") return handleMfaSetup(request, env, ctx);
  if (path === "/api/auth/mfa/verify" && method === "POST") return handleMfaVerify(request, env, ctx);

  if (path === "/api/assessments" && method === "POST") return handleAssessment(request, env, ctx);
  if (path === "/api/contact" && method === "POST") return handleContact(request, env, ctx);
  if (path === "/api/analytics/events" && method === "POST") return handleAnalytics(request, env);

  if (path === "/api/admin/overview" && method === "GET") {
    await permissionUser(request, env, "leads:read");
    return json({ ok: true, overview: await overview(env) });
  }
  if (path === "/api/admin/leads" && method === "GET") return handleLeadsList(request, env);
  if (path === "/api/admin/proposals" && method === "GET") return handleProposalList(request, env);
  if (path === "/api/admin/analytics/summary" && method === "GET") return handleAnalyticsSummary(request, env);
  const proposalSubmitMatch = path.match(/^\/api\/admin\/proposals\/([A-Za-z0-9_-]+)\/submit$/);
  if (proposalSubmitMatch && method === "POST") return handleProposalSubmit(request, env, ctx, proposalSubmitMatch[1]);
  const proposalSendMatch = path.match(/^\/api\/admin\/proposals\/([A-Za-z0-9_-]+)\/send$/);
  if (proposalSendMatch && method === "POST") return handleProposalSend(request, env, ctx, proposalSendMatch[1]);
  const leadMatch = path.match(/^\/api\/admin\/leads\/([A-Za-z0-9_-]+)$/);
  if (leadMatch && method === "GET") return handleLeadDetail(request, env, leadMatch[1]);
  if (leadMatch && method === "PATCH") return handleLeadUpdate(request, env, ctx, leadMatch[1]);
  const noteMatch = path.match(/^\/api\/admin\/leads\/([A-Za-z0-9_-]+)\/notes$/);
  if (noteMatch && method === "POST") return handleLeadNote(request, env, ctx, noteMatch[1]);
  const proposalMatch = path.match(/^\/api\/admin\/leads\/([A-Za-z0-9_-]+)\/proposal$/);
  if (proposalMatch && method === "POST") return handleProposalDraft(request, env, ctx, proposalMatch[1]);
  const aiMatch = path.match(/^\/api\/admin\/ai\/leads\/([A-Za-z0-9_-]+)\/assess$/);
  if (aiMatch && method === "POST") return handleAiAssess(request, env, ctx, aiMatch[1]);
  const approvalMatch = path.match(/^\/api\/admin\/approvals\/([A-Za-z0-9_-]+)\/resolve$/);
  if (approvalMatch && method === "POST") return handleApprovalResolve(request, env, ctx, approvalMatch[1]);

  if (path === "/api/admin/documents" && method === "POST") return handleDocumentUpload(request, env, ctx);
  const documentMatch = path.match(/^\/api\/admin\/documents\/([A-Za-z0-9_-]+)$/);
  if (documentMatch && method === "GET") return handleDocumentDownload(request, env, documentMatch[1]);

  if (path === "/api/admin/audit" && method === "GET") {
    await permissionUser(request, env, "settings:manage");
    const rows = await env.DB.prepare("SELECT id, actor, action, target, meta, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100").all();
    return json({ ok: true, audit: rows.results });
  }

  if (path === "/api/admin/approvals" && method === "GET") {
    await permissionUser(request, env, "ai:approve");
    const rows = await env.DB.prepare("SELECT * FROM approvals WHERE status = 'pending' ORDER BY created_at DESC").all();
    return json({ ok: true, approvals: rows.results });
  }

  return fail(404, "Endpoint not found.");
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    try {
      const response = await router(request, env, ctx);
      return withCors(request, env, response);
    } catch (error) {
      if (error instanceof Response) {
        return withCors(request, env, secureResponse(error));
      }
      console.error("Unhandled API error", error instanceof Error ? error.message : "unknown");
      return withCors(request, env, fail(500, "An internal error occurred."));
    }
  },

  async queue(batch: MessageBatch<NotificationMessage>, env: Env): Promise<void> {
    for (const message of batch.messages) {
      const result = await sendNotification(env, message.body);
      if (!result.sent) {
        console.warn("Notification not delivered", message.body.reference, result.reason);
        if (result.reason.includes("not configured")) message.ack();
        else message.retry();
      } else {
        message.ack();
      }
    }
  },

  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    const retention = Math.min(730, Math.max(30, Number(env.ANALYTICS_RETENTION_DAYS ?? "180")));
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM analytics_events WHERE created_at < datetime('now', '-${retention} days')`),
      env.DB.prepare(`DELETE FROM analytics_sessions WHERE last_seen_at < datetime('now', '-${retention} days')`),
      env.DB.prepare("DELETE FROM sessions WHERE datetime(expires_at) < datetime('now')"),
      env.DB.prepare("DELETE FROM audit_logs WHERE created_at < datetime('now', '-365 days')"),
    ]);
  },
};

interface ScheduledController {
  scheduledTime: number;
  cron: string;
}
