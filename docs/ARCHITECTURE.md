# Architecture

## 1. Overview

```text
Public visitor
  |
  | static SPA (Cloudflare Pages)
  v
React 19 + Vite + TypeScript + Tailwind v4
  |  local demo adapter (current)
  |  same-origin /api client (production, to be wired)
  v
Cloudflare Worker (Hono-free explicit router)
  |        |         |        |         |
  D1       KV        R2      Queues    AI provider
  data     rate      docs    notify    server only
           limits
```

The codebase separates:

- **Public site**: marketing, services, pricing, insights, assessment, contact, legal.
- **Client Intelligence**: protected internal CRM, delivery, finance, analytics and AI governance.
- **Data/domain layer**: `src/lib` for the demo adapter, scoring, validation, analytics, crypto and metrics.
- **Server**: `worker/` for production persistence and security.

There is no shared authentication context between the public site and the admin. Admin routes render in a separate shell and redirect unauthenticated users to `/admin/login`.

---

## 2. Frontend

### Routing

`src/App.tsx` defines two route trees:

1. `SiteLayout` with fixed public navigation, footer, consent banner and analytics.
2. `/admin/login` standalone, and `/admin/*` under `AdminLayout`.

Admin pages are lazy-loaded to keep the public initial bundle smaller. Unknown URLs render a designed 404 inside the public shell.

### State and persistence

- `src/lib/store.ts` is the local repository and session store.
- `useSyncExternalStore` exposes stable snapshots to React.
- Writes clone the database object, persist to `localStorage`, then notify subscribers.
- Auth sessions use `sessionStorage`.
- Analytics uses its own storage key so it can be cleared independently.
- Mutating repository functions check role permissions (for example, only an owner can reset data or change finance).

The local adapter is synchronous and immediate. A server adapter must introduce asynchronous actions, loading states and stale-data handling. The UI currently includes success and error messaging for local actions but would need network-aware states before production integration.

### Styling

`src/styles.css` holds the design tokens and primitive classes. Tailwind v4 compiles theme tokens from `@theme` and custom components from `@layer components`. Page-specific composition stays in JSX. No page loads a separate CSS file.

Accessibility:

- Focus-visible ring on interactive elements.
- Skip link.
- Semantic headings and labelled forms.
- No placeholder-as-label.
- Native disclosure elements for FAQs.
- Reduced-motion support.
- Charts have accessible labels or accompanying text.
- Data tables gained keyboard row activation where rows are clickable.
- The mobile menu traps scroll and closes on Escape and route change.

### Assessment

`src/pages/StartProject.tsx` is a six-step local state machine. Validation is shared with the server (`src/lib/validation.ts`). The form:

- Saves a draft in `sessionStorage`.
- Validates each step before advancing.
- Validates all fields again before submit.
- Tracks assessment start and completion analytics.
- Uses a honeypot and minimum elapsed time.
- Prevents duplicates in the local adapter for 30 minutes.
- Creates a lead and internal assessment immediately.
- Routes to a reference-based confirmation page.

### Admin

Each admin page reads directly from the repository hooks and calls guarded actions. Important workflows:

- Lead status/owner/follow-up updates create audit entries and activity events.
- Notes are internal and timestamped.
- Proposal drafts are generated from the lead's services and indicative budget.
- Submitting a proposal creates a human approval item.
- Marking sent is blocked until approved.
- Recording accepted is restricted to the finance-write role.
- AI outreach drafts create an approval item and a lead note; no external send occurs.
- Project milestones recalculate progress.
- Invoice statuses are owner-only.
- Analytics is aggregate and consent-aware.
- Settings can export local data or reset the demo.

---

## 3. Domain model

Core entities in `src/lib/types.ts`:

- `Lead` with contact, business, services, challenge, budget, meeting, score, assessment, status, owner, notes and consent.
- `AiAssessment` with seven weighted dimensions, classification, missing information, questions, next steps and metadata.
- `Client`, `Project`, `Task`, `Proposal`, `SupportRequest`, `Invoice`, `Expense`, `Campaign`, `TeamMember`, `ActivityEvent`, `AuditEntry`, `Approval`, `AgentConfig`, `AppSettings`.

The D1 schema mirrors these entities with JSON columns for arrays and assessment snapshots. JSON columns are deliberate for read-heavy snapshots; relational columns exist for query-critical fields such as status, score, reference and dates.

Commercial conversions to Naira use explicit indicative rates in `src/lib/scoring.ts` and `src/lib/metrics.ts`. These rates are display aids for the demo and must be replaced with a dated finance policy in production. No rate is presented as a guaranteed exchange rate.

---

## 4. TK AI Concierge architecture

The public assistant and its admin surface share a grounded conversation engine:

- `src/lib/concierge/knowledge.ts` builds the initial approved knowledge entries from the same service, industry, pricing and case-study data as the public site.
- `src/lib/concierge/engine.ts` performs intent detection, service and industry recognition, token-based knowledge retrieval, page-aware suggestions, answer composition and human/support escalation. It only answers from active knowledge entries.
- `src/lib/concierge/metrics.ts` provides aggregate conversation, lead, handover, feedback and intent metrics for the admin dashboard.
- `src/components/concierge/ConciergeWidget.tsx` owns the launcher, page-aware greeting, transcript, typing state, forms, feedback and mobile layout.
- `src/components/concierge/ConciergeForms.tsx` provides consent-based lead, handover and support forms. No form reports success until the local repository records it.
- `src/pages/admin/Concierge.tsx` manages conversations, transcripts, handovers, versioned knowledge, configuration, escalation rules and quality review.
- The local store synchronises across open browser tabs so an open admin view receives new conversations. This is demo-mode behaviour; production uses the server API.

The knowledge base is versioned in the local store and mirrored in the D1 schema (`worker/migrations/0003_concierge.sql`). The agent remains provider-independent: the local deterministic engine is active; no external model call is made unless a server provider is explicitly configured and wired.

The persona portrait is synthetic and stored locally at `public/images/concierge-avatar.jpg`. It is not a real person.

## 4A. API

The Worker uses a compact explicit router to avoid an unnecessary dependency. It returns JSON for all API endpoints except authenticated document downloads. Key endpoint groups:

- Health and configuration visibility.
- Auth: sign in, sign out, session, MFA setup and verify.
- Public intake: assessments, contact, analytics events.
- Admin: overview, leads, notes, proposals, approvals, AI assessment, documents, audit, analytics summary.
- Queue consumer: notification delivery.
- Scheduled handler: retention cleanup.

Error handling returns stable codes and, for validation, field-level messages. Thrown `Response` objects represent auth failures; unexpected errors return a generic 500 without leaking internals. No stack trace is sent to the client.

### CORS and cookies

Recommended deployment is same-site: Pages at the apex and Worker on `/api/*`. This permits `SameSite=Strict` cookies and reduces CSRF exposure. If a separate API subdomain is unavoidable, a security review is required before changing cookie attributes and CORS policy.

### D1

Prepared statements only. Writes that must be atomic use `batch`. Schema migrations live in `worker/migrations`. Indexes cover session lookup, lead status/score/duplicate detection, analytics type/date, audit and AI runs.

### KV, R2, Queues

- KV: durable rate-limit buckets.
- R2: documents, referenced by D1 metadata; encrypted at rest by Cloudflare.
- Queues: notification delivery retry. Failed notifications are retried and never presented as delivered.
- Scheduled: daily retention cleanup.

### AI provider abstraction

Provider calls are isolated in `worker/src/lib/ai.ts`:

1. Check configuration.
2. Check monthly budget cap.
3. Send a tightly scoped prompt with strict rules.
4. Parse and validate JSON.
5. Store the result and usage metadata.
6. Never modify the rule-engine score.
7. Never take an external action.

Swapping providers requires changing the adapter, not the domain model or UI.

---

## 5. Analytics architecture

`src/lib/analytics.ts`:

- Owns consent state, anonymous session metadata and events.
- Never reads form fields.
- Derives region from timezone.
- Stores in first-party localStorage in demo mode.
- Aggregates windows, sources, devices, top pages, funnel and campaigns.
- In production, the same events would post to `/api/analytics/events`; the Worker stores session and event records with no personal identifiers.

The analytics dashboard includes a clearly labelled demonstration dataset generated deterministically on first use. Live events are appended alongside. Retention changes prune older records. The admin can clear all local analytics.

---

## 6. Security architecture

See [SECURITY.md](SECURITY.md) for the full model. Summary:

- PBKDF2 password storage, hashed session tokens, HttpOnly/SameSite cookies.
- TOTP MFA with encrypted secrets.
- Role permissions enforced in both UI and server.
- Rate limits, Turnstile-ready intake, honeypots, timing checks, duplicate hashes.
- Prepared SQL, bounded JSON, cleaned strings, escaped notification HTML.
- Origin checks for mutations.
- Audit logging on privileged actions.
- AI guardrails and human approval.

---

## 7. Design decisions and trade-offs

1. **Local demo adapter instead of a half-wired API.** A complete, tested demo is more honest than a UI calling endpoints that were never deployed and might silently fail. The Worker is provided as a real foundation with explicit integration work remaining.
2. **No fake testimonials or client logos.** The brief requires verified testimonials only. Case studies are illustrative and labelled.
3. **No static dashboard image.** The showcase is composed from real responsive DOM components and is labelled demonstration data.
4. **No unlimited promises.** Pricing and terms explicitly exclude unlimited features, revisions or AI usage.
5. **Rule-based scoring by default.** It is explainable, deterministic and usable without a provider key. AI narrative is additive, not the source of the score.
6. **Server-side AI keys.** No API credentials exist in the frontend or in this repository.
7. **Single dark theme.** The reference is dark and the product is dark. A light theme would be a separate design exercise, not a token inversion.
8. **Evidence-led spacing.** Sections use generous vertical rhythm to match the premium reference. Some pages are intentionally long; the mobile layouts collapse cleanly.

---

## 8. Performance

- Vite production build with source maps for debugging.
- Admin routes split into separate chunks.
- Fonts self-hosted with `font-display: swap` and preload.
- No external image requests; decorative backgrounds are CSS/SVG.
- Animation limited to transform and opacity, with reduced-motion fallback.
- The homepage has a large DOM due to the dashboard preview and content sections. Further optimisation options: lazy-load below-fold sections, split the industry explorer, reduce icon imports, and move the dashboard preview to a lightweight component variant on mobile.
- Current initial JS is larger than ideal (~270KB gzip). This is acceptable for a premium marketing build but should be measured on the deployment target before launch.

---

## 9. Testing strategy

- Pure logic tests for scoring and validation.
- Cryptography and TOTP tests.
- Analytics aggregation tests with controlled dates.
- Store integration tests for the public intake and internal workflows.
- Browser QA scripts for responsive screenshots and route overflow checks.
- End-to-end Puppeteer script for assessment → admin lead → note → proposal.
- Manual visual review at 390, 768, 820, 1024 and 1440 widths.

There is no automated visual regression baseline yet. Add one before large redesigns.
