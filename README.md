# TK Software Solutions — 2027 platform

Premium public website, project assessment experience and TK Client Intelligence administration platform for **TK Software Solutions**.

The visual direction follows the supplied dark-navy reference: layered rounded-grid atmosphere, electric-blue and violet illumination, wide editorial typography, a floating enterprise dashboard showcase and a restrained, high-contrast interface.

---

## Preview

**Homepage**

![TK Software Solutions homepage](docs/preview/home-desktop.png)

**Project assessment**

![Six-step project assessment](docs/preview/assessment.png)

**TK AI Concierge and TK Client Intelligence**

![TK AI Concierge conversation](docs/preview/concierge.png)

![TK AI Concierge animated showcase](docs/preview/concierge-showcase.png)

![Executive overview](docs/preview/admin-overview.png)

![AI lead intelligence](docs/preview/admin-ai.png)

**Pricing and mobile**

![Pricing](docs/preview/pricing.png)

<img src="docs/preview/home-mobile.png" alt="Mobile homepage" width="360" />

More preview images are in [docs/preview](docs/preview):

- `admin-leads.png`, `admin-analytics.png`, `admin-mobile.png`, `admin-concierge.png`, `concierge-mobile.png`
- `service-ai.png`
- Full-resolution captures in the local, git-ignored `screenshots/` folder

---

## 1. Current status

### Working and tested in this repository

- Full public website with 25+ routes, responsive navigation and consistent design system.
- Homepage hero, animated/ambient background, capabilities, company introduction, service catalogue, industry explorer, selected work, process, AI showcase, pricing preview, insights and final CTA.
- Seven service detail pages, five industry detail pages, three case studies, four insight articles, pricing, contact, privacy and terms.
- Six-step project assessment with validation, progress, draft preservation, duplicate prevention, honeypot and minimum-completion-time checks, lead creation and a confirmation page.
- **TK AI Concierge**: page-aware auto greeting, premium conversational widget with a synthetic photorealistic persona, grounded knowledge retrieval, follow-up questions, service recommendations, pricing answers, lead capture, human handover, existing-client support and feedback.
- Admin-managed Concierge knowledge base (versioned, publish/disable, text-document import), conversation transcripts, lead/handover/support routing, agent configuration, escalation triggers, availability, retention and usage/quality review.
- TK Client Intelligence admin platform: authentication, role permissions, executive overview, leads, CRM, AI intelligence, proposals, clients, projects, tasks, support, analytics, marketing, reports, finance, team and settings.
- Transparent seven-dimension lead scoring with explanations, missing information, discovery questions and next steps.
- Human approval queue for proposals, pricing and external drafts. No automatic external send.
- First-party, consent-gated analytics with retention controls and a commercial analytics dashboard.
- MFA enrollment using TOTP and authenticator apps, role-based route and action guards, audit log.
- Configurable AI agent enable/approval settings.
- Local data export and demo reset.
- Unit/integration tests: **33 passing** across scoring, validation, cryptography, analytics, assessment persistence, duplicate/spam protections, authentication, MFA and proposal approval.
- Production build passes TypeScript checks and Vite build.

### Implemented but not deployed here

A Cloudflare Worker API, D1 schema and security layer live in `worker/`. It was type-checked and smoke-tested locally with Wrangler 4, local D1, local R2 and the local Queue simulator. It has **not** been deployed to a live Cloudflare account. The frontend in this repository uses a durable **browser-local demo adapter** for data and auth. This is deliberate and clearly surfaced in the UI. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/SECURITY.md](docs/SECURITY.md).

Do not describe the local demo as a production CRM. To go live, deploy the worker, connect the frontend data layer to `/api`, configure secrets and replace the seeded demonstration content.

---

## 2. Quick start

```bash
npm install
npm run dev
# http://localhost:5173
```

Build and test:

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

Worker type check:

```bash
npm run typecheck:worker
```

### Demo access

Local demo only. Browser-local auth is not a production security boundary.

Open `/admin/login` and choose **Owner demo**, **Admin demo** or **Analyst demo**. No demo password is stored in this repository. The role buttons create a local session for previewing permissions and workflows.

The previous demo credentials were removed and rotated after a credential-scanner alert. They no longer authenticate. See `docs/SECURITY.md` section 9A for the remediation record. In production, demo access is not shipped; create the first owner with `worker/scripts/create-admin.mjs`, use a strong password held only in your secret manager, and enrol MFA immediately. Remove the demo role buttons when the server-backed auth adapter is enabled.

---

## 3. Key routes

| Area | Route |
| --- | --- |
| Home | `/` |
| About | `/about` |
| Services | `/services` and `/services/:slug` |
| Industries | `/industries` and `/industries/:slug` |
| Work | `/work` and `/work/:slug` |
| Pricing | `/pricing` |
| Insights | `/insights` and `/insights/:slug` |
| Contact | `/contact` |
| Project assessment | `/start-project` |
| Confirmation | `/start-project/thank-you?ref=...` |
| Privacy / Terms | `/privacy`, `/terms` |
| Admin sign in | `/admin/login` |
| Admin workspace | `/admin/*` |
| AI Concierge admin | `/admin/concierge` |

Public and admin layouts are separate. `/admin/*` requires a valid active session and renders only inside the admin shell. The public footer contains a discreet team sign-in link.

---

## 4. Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4 through `@tailwindcss/vite`
- React Router 7
- Motion for scroll reveals and mobile menu
- Phosphor icon family
- Self-hosted Geist / Geist Mono
- Vitest + Testing Library utilities
- Production API: Cloudflare Workers, D1, KV, R2, Queues
- AI: provider-independent, OpenAI-compatible server interface; no browser-side API keys

No Supabase, Firebase, Vercel or Netlify dependencies are present.

---

## 5. Design system

Tokens and primitives are defined in `src/styles.css`:

- Deep navy surfaces (`ink-950` through `ink-600`) with violet, electric-blue and cyan accents.
- Single dark theme. No mid-page theme inversion.
- Geist for interface and editorial type; Geist Mono for metadata, labels and numerals.
- One radius family (14–28px cards, fully rounded navigation/actions).
- Reusable `.btn`, `.card`, `.glass`, `.input`, `.select`, `.textarea`, `.eyebrow`, `.section`, `.shell`.
- Rounded-tile hero atmosphere, layered glow shapes and a real DOM dashboard showcase.
- Motion respects `prefers-reduced-motion`; content is never dependent on a pointer.
- Visible focus rings, skip link, semantic forms with labels above inputs, inline errors and accessible empty states.
- No fake testimonials. Testimonials are omitted until verified client quotes exist.
- TK AI Concierge uses a **synthetic photorealistic persona** (`public/images/concierge-avatar.jpg`), labelled as AI. It is not a real person; replace it with a commissioned, rights-cleared brand persona before production.

---

## 6. Data modes and honesty boundaries

### Local demo mode (default)

- Records persist in `localStorage` under `tk.db.v3`.
- Auth session lives in `sessionStorage` and expires after eight hours.
- Analytics lives under `tk.analytics.data.v1`.
- Seeded records are labelled **Demo** in the interface where relevant.
- The dashboard showcase is explicitly labelled as illustrative demo data.
- The finance, client, project and marketing figures are seeded demonstration content.
- Resetting from **Settings → Data & audit** restores the seed.

### Production server mode

`worker/` provides:

- PBKDF2 password verification with per-user salt and 210,000 iterations.
- Hashed server-side session tokens, HttpOnly/SameSite=Strict cookies, expiry and revocation.
- TOTP MFA with AES-GCM encrypted secrets.
- Role permission checks on each privileged endpoint.
- Same-origin enforcement on mutations, rate limiting, payload size limits, input validation and output as JSON.
- D1 relational persistence with schema migrations.
- R2 document storage with authenticated download.
- KV rate limiting, Queues for notification delivery, scheduled retention cleanup.
- AI provider calls entirely server-side with monthly budget cap hook, structured outputs and run logging.
- Notification delivery through Resend when configured; otherwise the intake still succeeds and reports that no email was sent.

The frontend does **not** yet call the worker. Wire the repository functions in `src/lib/store.ts` to the `/api` endpoints before launch. Until then, treat this as a working product demonstration plus a deployable backend foundation, not a live business system.

---

## 7. AI system

### Lead Intelligence (active locally)

`src/lib/scoring.ts` implements a transparent, deterministic assessment:

- Problem clarity 20%
- Budget alignment 20%
- Timeline 15%
- Business fit 15%
- Decision authority 10%
- Project readiness 10%
- Long-term opportunity 10%

Each dimension returns a score and a reason. The engine surfaces missing information, recommended discovery questions and suggested next steps. It does not reject enquires automatically and does not invent revenue, headcount or budget facts.

The classification thresholds are: 78+ priority opportunity, 60+ qualified, 42+ nurture, below 42 early-stage enquiry.

### Six agents

| Agent | Role | Default approval |
| --- | --- | --- |
| Lead Intelligence | Assess and explain enquiries | Internal output only |
| Business Development | Draft follow-ups | Required |
| Proposal Assistant | Draft scope and proposal content | Required |
| Project Intelligence | Summarise delivery status and risks | Internal output only |
| Management Intelligence | Assemble management reports | Required |
| Website Content | Assist marketing content | Required |

Agent enablement and approval requirements are configurable in **AI lead intelligence** by an owner/settings manager. Even when approval is marked optional, the platform has no external-send integration, so nothing leaves the system automatically. Provider keys only exist server-side.

### Motion study

The animated Concierge showcase adapts the behaviour referenced by the supplied Mobbin item, identified as ToDesktop: an orbiting avatar badge, auto-advancing tabs with a progress rail, a typewriter conversation, tab-specific content transitions, glass surfaces with edge lighting and a pause-on-hover/focus interaction. It is an original implementation; no third-party assets or source code were copied. The Mobbin MCP preview required a paid plan, so the behaviour was studied from the live ToDesktop site and recreated with TK's own content and visual system. All motion collapses under `prefers-reduced-motion`.

### TK AI Concierge

The website assistant is a separate, grounded conversational system:

- Page-aware greeting after a configurable delay, dismissible per browser session.
- Natural-language intent detection, service/industry recognition and one-question-at-a-time follow-ups.
- Retrieval over **active knowledge-base entries** only. Company facts, service descriptions, prices, FAQs, industries and case studies are not hardcoded into a system prompt.
- Service recommendations with starting-price context and discovery caveats.
- Lead capture with explicit consent, deduplication, summary, qualification score and an admin follow-up task.
- Human handover and existing-client support workflows that never claim immediate human availability or expose private records.
- Consultation requests are recorded as requests; no booking is claimed without a working scheduling service.
- Feedback, unanswered-question flags, transcript retention/redaction and quality review.
- Admin configuration for greeting, delay, business hours, lead capture, handover, support, scheduling, source display, escalation triggers and message limits.
- All administrative changes are audited.

The grounded local engine is active. External provider narrative is not configured. No token cost or successful provider connection is simulated.

### Provider configuration

Without a provider key, rule-based scoring and deterministic report text remain fully functional. The UI explicitly says provider narrative is not configured. No fake successful connection is shown.

Required secrets:

```bash
wrangler secret put AI_PROVIDER_API_KEY
wrangler secret put AI_PROVIDER_BASE_URL
wrangler secret put AI_MODEL
wrangler secret put AI_MAX_MONTHLY_USD
```

---

## 8. Visitor analytics and privacy

Collected with consent only:

- Anonymous session identifier
- Timestamp
- Landing page, referrer, UTM source/medium/campaign
- Device category, browser, OS, screen dimensions
- Approximate timezone region
- Pages viewed, CTA clicks, assessment start/completion

Not collected:

- Names, emails or IP addresses in the analytics dataset
- Device fingerprints, session recordings or cross-site advertising identifiers
- Precise geolocation
- Any attempt to identify an anonymous visitor

The admin analytics screen shows a labelled 30-day demonstration dataset on first run so the dashboard is useful before traffic. It can be cleared in Settings. Retention defaults to 180 days and is configurable between 30 and 730 days. Consent can be changed from the footer at any time.

See `/privacy` for the public notice and `docs/SECURITY.md` for retention and rights procedures.

---

## 9. AI Concierge persona note

The portrait is a synthetic StyleGAN face obtained from `thispersondoesnotexist.com` for this demonstration. It does not depict a real person. The interface labels the agent as AI and the admin area labels the portrait as a synthetic persona. For a commercial launch, replace it with a commissioned or properly licensed brand persona and record the asset provenance.

## 10. Validation and tests

```bash
npm test
```

Coverage areas:

1. Scoring weights, classification, transparency and budget sensitivity.
2. AI Concierge intent detection, grounded retrieval, page context, human/support routing and honest unknown fallbacks.
3. Assessment validation by step, email/phone/URL checks and consent.
4. PBKDF2 derivation, base32, TOTP verification and drift window.
5. Analytics windowing, funnel metrics and zero-safe summaries.
6. Local persistence, duplicate prevention, honeypot and timing checks.
7. Owner/analyst sign-in, least privilege and MFA sign-in enforcement.
8. Proposal approval guardrails and AI-assisted outreach approval.
9. Concierge lead capture, handover, support, consent, knowledge versioning and permissions.
10. Production build and TypeScript checks.

Current result: **48 tests passing**, `tsc --noEmit` clean, worker type check clean, `vite build` successful.

Worker smoke test performed locally:

- D1 migrations applied successfully.
- Owner account generated, PBKDF2 sign-in verified.
- TOTP MFA enrolled and enforced at the next sign-in.
- Assessment created, duplicate blocked and lead retrieved through the admin API.
- Proposal draft, submit-for-approval, approve and mark-sent sequence verified.
- Analytics session/event ingestion and summary verified.
- R2 document upload and authenticated download verified.
- Unauthenticated admin access returned 401; a foreign origin returned 403.
- Health endpoint confirmed the D1 binding.

Not yet verified: live deployment, live email/AI providers, Turnstile, Cloudflare WAF, production load, backup restoration.

---

## 11. Screenshots captured during implementation

Screenshots are stored in `screenshots/` (excluded from git by default):

- `final-home-desktop.png` (full page), `final-home-1024.png`, `final-home-mobile.png`
- `concierge-greeting.png`, `final-concierge-chat.png`, `concierge-lead-success.png`, `final-concierge-showcase.png`, `final-concierge-mobile.png`, `final-admin-concierge.png`
- `final-about.png`, `final-services.png`, `final-service-ai.png`, `final-industry.png`, `final-work.png`, `final-case.png`, `final-pricing.png`, `final-article.png`, `final-contact.png`, `final-assessment.png`
- `final-admin-overview.png`, `final-admin-leads.png`, `final-admin-ai.png`, `final-admin-proposals.png`, `final-admin-analytics.png`, `final-admin-projects.png`, `final-admin-settings.png`, `final-admin-mobile.png`
- `e2e-thankyou.png`, `e2e-proposal.png`
- Supporting viewport checks: `home-390.png`, `home-768.png`, `home-820.png`, `home-1024.png`, `admin-mobile-leads.png`

Run `node scripts/capture.mjs`, `node scripts/routes.mjs`, `node scripts/a11y.mjs` and `node scripts/e2e.mjs` against the development server to regenerate evidence.

Regenerate with `node scripts/qa.mjs desktop`, `node scripts/qa.mjs mobile`, or `node scripts/qa.mjs admin` while the dev server is running. Chrome must be installed at the standard macOS path; adjust `CHROME` in the script otherwise.

---

## 12. Repository map

```text
src/
  components/       brand, site chrome, admin shell, charts, dashboard showcase, AI Concierge
  data/             services, industries, pricing, work, insights, legal content
  lib/              types, store, scoring, validation, analytics, crypto, metrics, currency, concierge engine
  pages/            public pages and admin pages
  styles.css        design tokens and shared primitives
worker/
  src/index.ts      Worker API router and endpoints
  migrations/       D1 schema including Concierge knowledge and transcripts
  src/lib/          auth/security, AI provider, notifications
  migrations/       D1 schema and indexes
  scripts/          first-owner generator
tests/              scoring, validation, crypto, analytics, store workflows
docs/               architecture, deployment, security
scripts/            browser QA, end-to-end, responsive checks
```

---

## 13. What remains before a real launch

These are real prerequisites, not hidden work:

1. Deploy Cloudflare Worker, D1, KV, R2 and Queues; apply migrations.
2. Create the production owner, enrol MFA and remove demo accounts.
3. Wire `src/lib/store.ts` to the worker endpoints or add a server-backed repository adapter, including Concierge conversations, knowledge entries, handovers and support requests.
4. Configure a verified email provider, notification recipients and Turnstile.
5. Configure an AI provider only if narrative generation is required.
6. Replace placeholder phone number and confirm public contact details.
7. Replace illustrative case studies, seeded finance/project records and the synthetic demo persona with approved brand assets.
8. Obtain permission before publishing any client name, logo, quote or metric.
9. Run a restore test for D1 backups and document the result.
10. Commission an independent security review before handling real client data.

Until those steps are complete, no claim should be made that the system is a live production CRM or that external integrations are active.
