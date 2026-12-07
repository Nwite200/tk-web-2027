# Security and data protection

This document describes the controls implemented in this repository, the security boundaries of the local demo and the obligations before handling real client data.

> The default frontend runs in browser-local demo mode. Browser-local auth is not a security boundary against a determined user with device access. Production security depends on deploying the Worker and connecting the frontend to it. Do not process real client data in the local demo.

---

## 1. Threat model

Primary concerns:

1. Unauthorised access to client enquiries, commercial records and internal analysis.
2. Enumeration or scraping of the public assessment.
3. Spam and automated form abuse.
4. Cross-site request forgery or session theft.
5. Privilege escalation between owner, admin, analyst and viewer.
6. Prompt injection or data leakage through AI features.
7. Exposure of API keys and provider credentials.
8. Loss or corruption of business records.
9. Mishandling of personal data and analytics consent.
10. Publishing unverified client claims or AI-invented facts.

---

## 2. Authentication

Production Worker:

- Passwords are derived with PBKDF2-HMAC-SHA-256, per-user random salt and 210,000 iterations. No plaintext password is stored.
- Verification uses a constant-time comparison.
- Session tokens are 256-bit random values. Only the SHA-256 hash is stored in D1.
- Session cookie flags: `HttpOnly`, `Secure` in production, `SameSite=Strict`, path `/`, eight-hour default expiry.
- Expired sessions are rejected and deleted. Logout deletes the session row and clears the cookie.
- Sign-in is rate limited by IP and email: eight attempts per fifteen minutes.
- Account status is checked on every authenticated request.
- MFA secrets are encrypted with AES-GCM using a key derived from `MFA_ENCRYPTION_KEY`.
- MFA uses TOTP with a ±30 second drift window. The previous and current windows are accepted.

Local demo:

- Passwords are PBKDF2-derived and verified in the browser.
- Sessions live in `sessionStorage` with an eight-hour expiry.
- MFA is genuinely functional with any TOTP authenticator.
- This demonstrates the flow but cannot protect against a user who can run JavaScript in their own browser. This limitation is stated in the UI and README.

Not yet implemented: password-reset email flow, invitation activation tokens, WebAuthn/passkeys. Do not imply they exist.

---

## 3. Authorisation

Role matrix:

| Capability | Owner | Admin | Analyst | Viewer |
| --- | --- | --- | --- | --- |
| View leads | Yes | Yes | Yes | Yes |
| Edit leads | Yes | Yes | Yes | No |
| View clients | Yes | Yes | Yes | Yes |
| Edit clients | Yes | Yes | No | No |
| View projects | Yes | Yes | Yes | Yes |
| Manage projects/tasks | Yes | Yes | No | No |
| View proposals | Yes | Yes | Yes | Yes |
| Manage proposals | Yes | Yes | Yes | No |
| View finance | Yes | Yes | No | Yes |
| Change finance | Yes | No | No | No |
| Run AI agents | Yes | Yes | Yes | No |
| Approve AI output | Yes | Yes | No | No |
| View analytics | Yes | Yes | Yes | Yes |
| Manage team | Yes | No | No | No |
| Manage settings | Yes | No | No | No |

UI gating exists in the frontend. The Worker independently enforces permissions on every privileged endpoint; UI gating is never the only control. Viewer and analyst restrictions are covered by tests.

Public routes and admin routes are separated. `/api/admin/*` requires a session and the relevant permission.

---

## 4. Request protection

- JSON body size limits (assessment 40KB, other payloads smaller).
- String fields are trimmed, stripped of control characters and length-limited.
- Server-side validation reuses the same schema as the form, but the client result is never trusted.
- All database queries use prepared statements with bound values.
- API responses are JSON with `no-store`, `nosniff`, `DENY` and `no-referrer` headers.
- Mutating requests are rejected when the `Origin` does not match `ALLOWED_ORIGIN`.
- Cookies are SameSite=Strict. The recommended deployment places the API on the same site as the frontend.
- Rate limits: assessments per IP per hour, contact per IP per hour, login per IP+email, analytics batches per IP per minute.
- Honeypot field, minimum elapsed time (3.5 seconds) and optional Cloudflare Turnstile verification protect public intake.
- Duplicate submissions are identified by a SHA-256 hash of normalised email and the first 200 characters of the problem statement within a 30-minute window.
- There is no HTML email rendering of user input in the worker notification template without escaping.
- No uploaded file is executed. Uploads are size-limited and filename-sanitised; downloads require a session.
- Audit logs capture privileged actions without logging passwords, tokens or AI secrets.

---

## 5. AI security

- Provider credentials are Worker secrets. They are never sent to the browser.
- The AI prompt receives only the enquiry context required for analysis.
- System instructions forbid invented budgets, revenue, headcount or requirements.
- Output is parsed as strict JSON and validated; malformed output is discarded.
- The deterministic score is not changed by AI narrative output.
- AI cannot reject a prospect, send an external message, change pricing, publish content or initiate finance actions.
- Proposals cannot be marked sent until a human with approval permission has approved them.
- Reviewers can reject or approve with a note. Decisions are recorded with reviewer identity and timestamp.
- AI run status, model and token counts are logged. Failures do not block intake.
- The monthly budget cap is enforced when configured. Provider cost is not fabricated.
- Prompt-injection risk is reduced by treating user content as data, not instructions; however, a full adversarial review is recommended before enabling autonomous actions.

---

## 6. AI Concierge security and privacy

- The Concierge answers from active, approved knowledge entries and refuses to guess when confidence is low.
- It never accesses private project records, invoices or another client's data. Existing-client support captures a ticket reference and routes the request for human verification.
- Contact details are requested only for a voluntary follow-up action. Consent is explicit and separate from starting a chat. Visitors can continue anonymously.
- Conversation transcripts, page context, selected facts, feedback and summaries are stored as personal data where they contain identifying details.
- The default retention is 180 days, configurable by an authorised Concierge manager. Administrators can close or redact a transcript; related lead, support and handover records follow their own retention rules.
- Human availability is derived from configured business hours; the assistant never claims a person is online unless the configuration says so.
- Meeting requests are recorded as requests, not confirmed bookings, unless a scheduling service confirms them. No calendar integration is configured.
- Escalation triggers, lead capture, support, handover, scheduling and the agent itself can be disabled. All configuration and knowledge changes are audited.
- The portrait is a synthetic StyleGAN persona, not a real person. It is labelled as AI. Do not replace it with a real person's likeness without consent and an appropriate licence.
- Production conversation persistence requires the Concierge Worker endpoints and D1 tables in migration 0003; those are present at schema level but not yet wired to the frontend adapter.

## 6A. Analytics and privacy

First-party analytics is consent-gated and designed for aggregate decisions.

- No fingerprinting, session replay, advertising pixels or cross-site identifiers.
- No names, emails or IP addresses are written to the analytics dataset.
- Approximate region is derived from timezone.
- Anonymous session IDs are random and not linked to lead records.
- Retention defaults to 180 days and is configurable between 30 and 730 days.
- Consent can be changed from the footer; declining prevents analytics collection.
- The admin interface clearly labels seeded analytics and permits clearing all local analytics.
- The production Worker has a scheduled retention job that prunes analytics and expired sessions daily.

Data subject requests should be routed to the documented privacy contact. Verify identity before disclosing or deleting personal data. Record the request, decision and completion.

---

## 7. Data protection and retention

Suggested schedule, subject to legal and contractual review:

| Data | Retention |
| --- | --- |
| Website analytics | 180 days default, max 730 |
| Assessment enquiries | 24 months from last meaningful contact |
| Client project records | Contract term plus required legal/tax period |
| Support records | Duration of managed service plus 24 months |
| Audit logs | 365 days (production retention job) |
| AI run logs | 365 days unless needed for an investigation |
| Sessions | Deleted on expiry or logout |
| Backups | Daily 14 days, weekly 8 weeks, monthly 12 months |

Do not retain data indefinitely by default. Document any legal hold that overrides the schedule.

---

## 8. Backups and recovery

- D1 export is the baseline. See the deployment guide for the command.
- Backups must be encrypted and access-controlled.
- A restore test must be performed into an isolated environment before claiming backup coverage.
- R2 documents need an independent export/versioning decision.
- Test that credentials, sessions and audit logs are consistent after a restore.
- Record the outcome of every restore test.

At the time of this repository, no Cloudflare deployment or restore test has been performed. Do not claim that backups are verified.

---

## 9. Known gaps and honest limitations

1. The frontend is not yet connected to the Worker API.
2. No production deployment, load test or restore test has been performed in this environment.
3. Password reset and email-based invitations are not implemented.
4. No independent penetration test or accessibility audit has been completed beyond the automated axe checks.
5. Demo records, demo credentials and demo analytics exist in the local build and must not be promoted to production.
6. Payment reconciliation is an interface only; no provider is connected.
7. Email and WhatsApp delivery are not configured.
8. Case studies are illustrative, client details are anonymised and metrics are labelled on each page.
9. The AI narrative path is implemented but has not been exercised against a live provider.
10. The local demo localStorage can be read by anyone with access to the browser profile.
11. Concierge conversations and knowledge currently use the browser-local adapter; the production D1 schema exists but the frontend-to-Worker integration is still pending.
12. The Concierge synthetic persona is a demonstration asset and requires replacement or documented licensing for commercial use.

Treat these as release blockers, not footnotes. If a requirement cannot be met, state it rather than simulating success.

---

## 9A. Credential exposure remediation

A credential scanner reported static demo passwords committed to the public repository. No live production system used those values. The following remediation was applied:

- Removed all plaintext demo passwords from source, documentation, tests and committed screenshots.
- Replaced password-based demo sign-in with local-only role access (`owner`, `admin`, `analyst`) that is available only on localhost or the development server.
- Rotated the seeded local password hashes so the previously exposed values no longer authenticate.
- Removed the old demo login screenshot from the repository.
- Rewrote Git history to remove the exposed strings and force-pushed the cleaned history.
- Documented that production demo access must be removed when the Worker-backed authentication adapter is enabled.

The old credential values must be treated as compromised even though they were demo-only. Do not reuse them anywhere. If the scanner alert remains visible against an old commit, mark it resolved after confirming that the credential has been rotated and the commit is no longer on a branch.

## 10. Incident response

1. Contain: revoke sessions, rotate secrets, disable affected integrations.
2. Assess: determine data affected, number of individuals, regulatory threshold and client impact.
3. Preserve evidence: export relevant audit logs and provider records.
4. Notify: inform the owner and, where legally required, affected individuals and the Nigeria Data Protection Commission or relevant authority.
5. Remediate: patch the cause, add a regression test and review adjacent controls.
6. Record: write a post-incident report with timeline, impact and corrective actions.

Do not delete logs during an investigation. Do not publicly speculate about impact before facts are established.
