import type { Env, NotificationMessage } from "./security";

interface NotificationResult {
  sent: boolean;
  reason: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] ?? char));
}

/**
 * Sends an internal notification through Resend when configured.
 * If credentials are absent, the intake still succeeds and the result clearly says
 * that no email was sent. Nothing is reported as delivered without a provider receipt.
 */
export async function sendNotification(env: Env, message: NotificationMessage): Promise<NotificationResult> {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) {
    return { sent: false, reason: "Email provider is not configured." };
  }
  const subject =
    message.type === "assessment.created"
      ? `New assessment: ${message.company || message.name} (${message.reference})`
      : `New contact enquiry: ${message.company || message.name} (${message.reference})`;
  const html = `
    <h2 style="font-family:Arial,sans-serif;color:#111">${escapeHtml(subject)}</h2>
    <table style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse">
      <tr><td style="padding:4px 12px 4px 0;color:#666">Reference</td><td>${escapeHtml(message.reference)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Contact</td><td>${escapeHtml(message.name)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Company</td><td>${escapeHtml(message.company)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0;color:#666">Email</td><td>${escapeHtml(message.email)}</td></tr>
      ${message.score !== undefined ? `<tr><td style="padding:4px 12px 4px 0;color:#666">Score</td><td>${message.score}/100 (${escapeHtml(message.classification ?? "")})</td></tr>` : ""}
    </table>
    <p style="font-family:Arial,sans-serif;font-size:12px;color:#666;margin-top:20px">Internal notification from TK Client Intelligence. Human review is required before commercial commitments.</p>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: env.FROM_EMAIL ?? "TK Software Solutions <notifications@tksoftwaresolutions.com>",
        to: [env.NOTIFY_EMAIL],
        subject,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { sent: false, reason: `Email provider returned ${response.status}.` };
    return { sent: true, reason: "Notification accepted by provider." };
  } catch {
    return { sent: false, reason: "Email provider request failed." };
  }
}
