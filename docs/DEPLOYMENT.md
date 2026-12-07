# Deployment guide

This guide describes the intended production topology for the TK Software Solutions platform. The public frontend is a static Vite build. The API is a Cloudflare Worker bound to D1, KV, R2 and Queues. The website can be hosted on Cloudflare Pages; the Worker is routed under `/api/*` on the same domain to preserve same-site cookies.

> Status: the worker, migrations and configuration are present and type-checked. They have not been deployed or executed against live Cloudflare resources from this environment. Follow the verification checklist before launch and do not announce features until each check passes.

---

## 1. Prerequisites

- Node.js 22+
- A Cloudflare account with Workers, Pages, D1, KV, R2 and Queues enabled
- `wrangler` authenticated: `cd worker && npx wrangler login`
- A GitHub repository for history and review (this repo)
- Domain access for `tksoftwaresolutions.com` if using a custom domain

---

## 2. Create infrastructure

Run from `worker/`.

```bash
# Relational database
npx wrangler d1 create tk-client-intelligence

# Cache and rate limiting
npx wrangler kv namespace create CACHE

# Protected documents
npx wrangler r2 bucket create tk-client-documents

# Background notifications
npx wrangler queues create tk-notifications
```

Copy the returned D1 database ID and KV namespace ID into `wrangler.toml`, replacing the `REPLACE_WITH_*` placeholders. Create a separate set of resources for staging. Never point staging at production D1.

For two environments, use Wrangler environments:

```toml
[env.staging]
name = "tk-client-intelligence-api-staging"
vars = { ENVIRONMENT = "staging", ALLOWED_ORIGIN = "https://staging.tksoftwaresolutions.com" }

[[env.staging.d1_databases]]
binding = "DB"
database_name = "tk-client-intelligence-staging"
database_id = "..."
```

Repeat for KV, R2 and Queues. See Cloudflare's Wrangler environment documentation for exact syntax.

---

## 3. Apply migrations

Local:

```bash
npm install
npm run db:migrate:local
```

Remote:

```bash
npm run db:migrate:remote
```

This applies the initial schema and `0003_concierge.sql` for knowledge entries, Concierge configuration, conversations, messages and handovers. Review the generated SQL before applying to production. The schema creates users, sessions, leads, notes, clients, projects, tasks, proposals, approvals, support requests, invoices, expenses, campaigns, analytics sessions/events, audit logs, AI runs, documents, team members and settings.

Do not store the migration output in the repository if it includes a real password hash. Hashes are still sensitive.

---

## 4. Create the first owner

Generate a single INSERT statement. Use a unique, long password and do not reuse the local demo credentials.

```bash
cd worker
EMAIL=owner@tksoftwaresolutions.com \
NAME="Owner Name" \
PASSWORD="$(openssl rand -base64 24)" \
node scripts/create-admin.mjs > /tmp/tk-admin.sql

npx wrangler d1 execute tk-client-intelligence --remote --file=/tmp/tk-admin.sql
rm /tmp/tk-admin.sql
```

Sign in, enroll MFA, then verify that sign-in requires the code. Create any other team members through an owner-controlled server process; invitation email delivery is not yet implemented.

---

## 5. Configure secrets

Set server-side secrets only. Never add them to source control or the static frontend.

```bash
cd worker
npx wrangler secret put MFA_ENCRYPTION_KEY        # 32+ random characters
npx wrangler secret put AI_PROVIDER_API_KEY      # only if AI narrative is enabled
npx wrangler secret put AI_PROVIDER_BASE_URL     # OpenAI-compatible endpoint
npx wrangler secret put AI_MODEL
npx wrangler secret put AI_MAX_MONTHLY_USD
npx wrangler secret put RESEND_API_KEY           # only if email notifications are enabled
npx wrangler secret put NOTIFY_EMAIL
npx wrangler secret put FROM_EMAIL
npx wrangler secret put TURNSTILE_SECRET_KEY     # recommended for the public assessment
```

`MFA_ENCRYPTION_KEY` must be at least 32 characters. Rotating it requires re-enrolling MFA for affected users because existing MFA secrets are encrypted with the old key.

If AI or email credentials are absent, the system must continue to operate without them and must not display a false "connected" state.

---

## 6. Deploy the worker

Local preview:

```bash
cd worker
npx wrangler dev --var ENVIRONMENT:development --var ALLOWED_ORIGIN:http://localhost:8787
```

`ENVIRONMENT=development` allows the session cookie over local HTTP. Never use it in production.

Deploy:

```bash
cd worker
npx wrangler deploy
```

Set the route to the same domain as the frontend, for example:

```toml
[[routes]]
pattern = "tksoftwaresolutions.com/api/*"
zone_name = "tksoftwaresolutions.com"
```

On a `workers.dev` domain, update `ALLOWED_ORIGIN` to the exact frontend origin. If frontend and API are on different sites, the session cookie will require `SameSite=None; Secure` and the architecture needs an explicit CSRF review. The default and recommended deployment is same-site.

Check:

```bash
curl https://tksoftwaresolutions.com/api/health
```

Expected result: `ok: true`, `db: true`, and explicit configuration flags. A `db: false` means the D1 binding or migration is wrong.

---

## 7. Deploy the frontend

```bash
npm ci
npm run typecheck
npm test
npm run build
```

Create a Cloudflare Pages project connected to GitHub. Build settings:

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22

For SPA routing, Pages must serve `index.html` for unknown paths. Add a `_redirects` file in `public/`:

```text
/* /index.html 200
```

Add it only if the hosting provider does not already handle SPA fallback; test direct navigation to `/services`, `/admin/login` and `/start-project/thank-you`.

Set a staging branch or preview environment with:

- A separate API route/binding
- A separate D1 database
- A separate R2 bucket and Queue
- `ALLOWED_ORIGIN` matching the preview domain exactly

Do not let preview deployments write to production data.

---

## 8. Connect the frontend to the API

Before launch, replace the browser-local repository in `src/lib/store.ts` with server-backed calls, or add a repository adapter selected by environment. The current local store is a complete, testable demo, not a remote client.

Minimum integration surface:

| Feature | Endpoint |
| --- | --- |
| Sign in / out / session | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session` |
| MFA | `POST /api/auth/mfa/setup`, `POST /api/auth/mfa/verify` |
| Assessment | `POST /api/assessments` |
| Contact | `POST /api/contact` |
| Analytics ingest | `POST /api/analytics/events` |
| Overview | `GET /api/admin/overview` |
| Leads | `GET /api/admin/leads`, `GET/PATCH /api/admin/leads/:id`, `POST /api/admin/leads/:id/notes` |
| Proposals | `GET /api/admin/proposals`, `POST /api/admin/leads/:id/proposal`, `POST /api/admin/proposals/:id/submit`, `POST /api/admin/proposals/:id/send` |
| AI assess | `POST /api/admin/ai/leads/:id/assess` |
| Approvals | `GET /api/admin/approvals`, `POST /api/admin/approvals/:id/resolve` |
| Analytics | `GET /api/admin/analytics/summary` |
| Documents | `POST /api/admin/documents`, `GET /api/admin/documents/:id` |
| Audit | `GET /api/admin/audit` |
| Concierge knowledge/config/conversations | **Schema ready; API endpoints still to be implemented/wired** |

Requests need `credentials: "include"` and, for mutations, `x-tk-client: web`. The Worker enforces same-origin and session permissions. Remove the demo credential panel from the login screen when production auth is connected.

Required repository changes:

1. Make actions asynchronous and surface server errors in the UI.
2. Replace local session storage with the server session endpoint.
3. Use the server-side lead ID/reference as the source of truth.
4. Keep optimistic UI only where rollback is implemented.
5. Add loading states for admin tables. The current local actions are synchronous, so network latency states do not yet exist.

---

## 9. Notifications

Two paths exist:

- If the `NOTIFICATIONS` queue binding exists, submissions enqueue a message and the queue consumer attempts delivery.
- Without a queue, the worker attempts direct delivery with `ctx.waitUntil`.

Resend is the implemented provider interface. If credentials are missing, intake still succeeds and the result says no email was sent. Never report delivery without a provider acceptance response. Configure SPF, DKIM and DMARC before relying on email.

---

## 10. AI provider

The provider must expose an OpenAI-compatible `/chat/completions` endpoint with JSON response support. The worker:

- Keeps keys server-side.
- Sends only the submitted enquiry context required for the narrative.
- Requests strict JSON and validates the result.
- Stores model, token counts, status and a short detail in `ai_runs`.
- Leaves the deterministic score unchanged.
- Does not send anything externally.
- Enforces a monthly cap when `AI_MAX_MONTHLY_USD` is configured. Provider cost must be supplied by billing reconciliation; the worker does not invent a per-token price.

If the provider is unavailable, the assessment still saves with the rule-engine report.

---

## 11. Backups and restoration

D1 has point-in-time recovery on supported plans, but a backup is not a control until restoration has been tested.

Recommended procedure:

```bash
npx wrangler d1 export tk-client-intelligence --remote --output=backup-$(date +%F).sql
```

- Store exports in encrypted storage with least-privilege access.
- Back up R2 documents separately using an R2 lifecycle/export strategy.
- Retention: keep daily backups for 14 days, weekly for 8 weeks, monthly for 12 months, subject to privacy retention.
- Quarterly restore test into a non-production database.
- Record who performed the test, when, what was restored and any discrepancies.
- Never restore production data into a shared staging environment that other people can access.

Document the restoration result in an operations log. If a restore has not been tested, state that clearly.

---

## 12. Verification checklist

Before announcing a launch:

- [ ] `npm run typecheck`, `npm test`, `npm run build` pass on the deployment commit.
- [ ] Worker `tsc` type check passes.
- [ ] All migrations applied to the target D1 database.
- [ ] `/api/health` returns database connected.
- [ ] Public assessment creates a lead, returns a reference and notifies the correct mailbox.
- [ ] Duplicate assessment and rate limit tests behave as expected.
- [ ] Owner sign-in works; MFA enrollment works; a second sign-in requires the code.
- [ ] Analyst cannot change finance, settings, team or approvals.
- [ ] Public visitor receives 401 from every `/api/admin/*` endpoint.
- [ ] Turnstile blocks automated submissions when enabled.
- [ ] Proposal cannot be sent before human approval.
- [ ] AI provider failure does not block intake or invent a result.
- [ ] Analytics does not record when consent is denied; retention job runs.
- [ ] The Concierge greeting respects the configured delay and dismissal; it does not appear on contact/assessment routes.
- [ ] Concierge knowledge changes are versioned, active-only entries are retrieved and disabled entries cannot be quoted.
- [ ] Concierge lead capture shows no success when persistence fails and records explicit consent.
- [ ] Human handover never claims immediate availability; support requests do not disclose private records without verification.
- [ ] Concierge transcript retention and redaction work, and the synthetic persona is clearly labelled.
- [ ] R2 document download requires a valid session.
- [ ] Backup export succeeds and a restore has been tested in isolation.
- [ ] Security headers observed on HTML and API responses.
- [ ] Privacy policy, terms and contact details reflect the live entity.
- [ ] Demo records removed or explicitly labelled in production.
- [ ] Staging and production are isolated.
- [ ] No secrets or source maps exposing private data are served.

---

## 13. Rollback

- Frontend: redeploy the previous successful Pages deployment.
- Worker: `wrangler deployments list`, then roll back to the previous version in the dashboard.
- D1: apply a forward corrective migration. Do not edit an applied migration in place.
- R2: objects are versioned only if object versioning is enabled; otherwise restore from the documented export.
- Rotate any credential that may have been exposed during the incident.

A rollback that loses recent writes is still preferable to running a compromised build. Communicate the data impact honestly.
